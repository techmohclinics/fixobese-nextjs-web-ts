"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/providers/toast-provider";
import useUiLabels from "@/hooks/use-ui-label";
import {
  classifyFailure,
  newIdempotencyKey,
  type SubmitFailure,
} from "@/lib/submit/safe-submit";

export type SubmitContext = {
  /** One key per user intent; the same value on every retry of that intent. */
  idempotencyKey: string;
  /** After a partial save: only these parts are left to send. */
  retryParts?: string[];
};

export type SafeSubmitOptions<TInput, TResult> = {
  submit: (input: TInput, context: SubmitContext) => Promise<TResult>;
  /** `false` when the ERP can't replay a keyed write: no blind retry, "Check status" instead. */
  keySupport?: boolean;
  /** Re-fetch the record; return the result when the write did commit, else nothing. */
  verify?: () => Promise<TResult | null | undefined>;
  onSuccess?: (result: TResult) => void;
  /** Label for the success toast (no placeholders). Default: none. */
  successLabelKey?: "COMMON_SAVED";
};

type Status = "idle" | "pending" | "success" | "error";

const isOnline = () => typeof navigator === "undefined" || navigator.onLine;

/**
 * The one helper every write goes through (FND-017): double-submit guard, one
 * idempotency key per intent, safe retry, conflict / offline / partial-save
 * handling, and success only after a confirmed response.
 */
export default function useSafeSubmit<TInput, TResult>(
  options: SafeSubmitOptions<TInput, TResult>,
) {
  const router = useRouter();
  const { toast } = useToast();
  const { getUiLabel } = useUiLabels();
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  const [status, setStatus] = useState<Status>("idle");
  const [failure, setFailure] = useState<SubmitFailure | null>(null);
  const [online, setOnline] = useState(true);
  const keyRef = useRef<string | null>(null);
  const inflight = useRef<Promise<TResult | undefined> | null>(null);
  const seq = useRef(0);
  const edited = useRef(false);
  const lastInput = useRef<TInput | undefined>(undefined);
  const retryParts = useRef<string[] | undefined>(undefined);

  useEffect(() => {
    const sync = () => setOnline(isOnline());
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  const succeed = useCallback(
    (result: TResult) => {
      keyRef.current = null;
      retryParts.current = undefined;
      setFailure(null);
      setStatus("success");
      if (optionsRef.current.successLabelKey)
        toast({
          message: getUiLabel(optionsRef.current.successLabelKey),
          tone: "success",
        });
      optionsRef.current.onSuccess?.(result);
    },
    [getUiLabel, toast],
  );

  const run = useCallback(
    (input: TInput): Promise<TResult | undefined> => {
      // Same intent still in flight (double click, Enter + click): no second request.
      if (inflight.current && !edited.current) return inflight.current;
      lastInput.current = input;
      if (!isOnline()) {
        setOnline(false);
        setFailure({
          ...classifyFailure(new Error("offline"), {
            keySupport: true,
            online: false,
          }),
          labelKey: "ERR_OFFLINE_BANNER",
          kind: "network",
        });
        setStatus("error");
        return Promise.resolve(undefined);
      }
      edited.current = false;
      const key = (keyRef.current ??= newIdempotencyKey());
      const mine = ++seq.current;
      setStatus("pending");
      setFailure(null);
      const promise = (async () => {
        try {
          const result = await optionsRef.current.submit(input, {
            idempotencyKey: key,
            retryParts: retryParts.current,
          });
          // A newer save started meanwhile: this answer must not overwrite its state.
          if (mine !== seq.current) return result;
          succeed(result);
          return result;
        } catch (error) {
          if (mine !== seq.current) return undefined;
          const next = classifyFailure(error, {
            keySupport: optionsRef.current.keySupport !== false,
            online: isOnline(),
          });
          retryParts.current = next.failedParts;
          if (next.unauthenticated) {
            // Session ended: nothing is kept and nothing is re-sent after sign-in.
            keyRef.current = null;
            router.replace("/?reason=session");
            setStatus("idle");
            return undefined;
          }
          setFailure(next);
          setStatus("error");
          return undefined;
        } finally {
          if (mine === seq.current) inflight.current = null;
        }
      })();
      inflight.current = promise;
      return promise;
    },
    [router, succeed],
  );

  /** Call when the user changes the form: the next save is a new intent with a new key. */
  const markEdited = useCallback(() => {
    edited.current = true;
    keyRef.current = null;
    setStatus((current) => (current === "success" ? "idle" : current));
  }, []);

  const retry = useCallback(
    () =>
      lastInput.current === undefined
        ? Promise.resolve(undefined)
        : run(lastInput.current),
    [run],
  );

  /** Prove whether an unconfirmed write committed (re-fetch), never assume. */
  const checkStatus = useCallback(async () => {
    setStatus("pending");
    try {
      const found = await optionsRef.current.verify?.();
      if (found) return succeed(found);
      // Not saved: a fresh attempt is safe, so give it a new key.
      keyRef.current = null;
      setFailure({
        ...classifyFailure(new Error("unverified"), {
          keySupport: true,
          online: isOnline(),
        }),
        labelKey: "ERR_NOT_SAVED",
        canRetry: true,
        commitUnknown: false,
      });
      setStatus("error");
    } catch {
      setFailure({
        ...classifyFailure(new Error("unverified"), {
          keySupport: true,
          online: isOnline(),
        }),
        labelKey: "ERR_COMMIT_UNKNOWN",
        canRetry: false,
        commitUnknown: true,
      });
      setStatus("error");
    }
  }, [succeed]);

  const reset = useCallback(() => {
    seq.current += 1;
    inflight.current = null;
    keyRef.current = null;
    retryParts.current = undefined;
    setFailure(null);
    setStatus("idle");
  }, []);

  return {
    run,
    retry,
    checkStatus,
    markEdited,
    reset,
    status,
    isPending: status === "pending",
    failure,
    online,
    /** Spread on the Save button: disabled and busy while a write is in flight. */
    submitProps: {
      "aria-busy": status === "pending",
      disabled: status === "pending",
    } as const,
  };
}
