import { AppError, errorToLabelKey } from "@/lib/errors/app-error";
import type { UiLabelKey } from "@/types";

/** Header the ERP reads to return the first answer again for a retried write (portal.md). */
export const IDEMPOTENCY_HEADER = "Idempotency-Key";

export const newIdempotencyKey = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

/** Fetch options carrying the key. Spread into `apiRequest` for a keyed write. */
export const keyedRequest = (key: string) => ({
  headers: { [IDEMPOTENCY_HEADER]: key },
  idempotent: true as const,
});

/**
 * Throw this from `submit` when a multi-part save only partly worked (for
 * example the record saved but the attachment failed). `failedParts` are the
 * names shown to the user; the next attempt gets them as `retryParts`.
 */
export class PartialSaveError extends Error {
  constructor(
    readonly failedParts: string[],
    readonly savedParts: string[] = [],
  ) {
    super("partial_save");
    this.name = "PartialSaveError";
  }
}

export type SubmitFailure = {
  labelKey: UiLabelKey;
  /** Values for the label's placeholders (partial save). */
  params?: Record<string, string>;
  kind: string;
  fieldErrors?: Record<string, string[]>;
  /** A retry is safe (same key), so "Try again" is offered. */
  canRetry: boolean;
  /** We sent the write but can't tell if it committed and have no key to replay it. */
  commitUnknown: boolean;
  conflict: boolean;
  unauthenticated: boolean;
  failedParts?: string[];
};

/** Map anything thrown by a write to labels and flags; backend text never leaves here. */
export function classifyFailure(
  error: unknown,
  options: { keySupport: boolean; online: boolean },
): SubmitFailure {
  const base = {
    kind: "unknown",
    canRetry: true,
    commitUnknown: false,
    conflict: false,
    unauthenticated: false,
  };
  if (error instanceof PartialSaveError) {
    return {
      ...base,
      kind: "partial",
      labelKey: "ERR_PARTIAL_SAVE",
      params: { failedParts: error.failedParts.join(", ") },
      failedParts: error.failedParts,
    };
  }
  if (!(error instanceof AppError))
    return { ...base, labelKey: errorToLabelKey(error) };

  const failure: SubmitFailure = {
    ...base,
    kind: error.kind,
    labelKey: errorToLabelKey(error),
    ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
  };
  if (error.kind === "conflict")
    return { ...failure, conflict: true, canRetry: false };
  if (error.kind === "unauthenticated")
    return { ...failure, unauthenticated: true, canRetry: false };
  if (error.kind === "network" || error.kind === "timeout") {
    // Without a key a replay could write twice: never offer a blind retry.
    if (!options.keySupport)
      return {
        ...failure,
        labelKey: "ERR_COMMIT_UNKNOWN",
        commitUnknown: true,
        canRetry: false,
      };
    if (error.kind === "network" && !options.online)
      return { ...failure, labelKey: "ERR_OFFLINE_BANNER" };
  }
  if (error.kind === "validation" || error.kind === "forbidden")
    return { ...failure, canRetry: false };
  return failure;
}
