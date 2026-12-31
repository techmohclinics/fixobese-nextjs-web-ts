"use client";

import { useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { waitParts, type AppLinkState } from "@/lib/patient/app-link";
import type { PlainUiLabelKey } from "@/types";
import { useToast } from "@/providers/toast-provider";
import Checkbox from "@/components/ui/checkbox";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";

type Props = {
  patientId: string;
  /** What is known now; the ERP has the last word on every send. */
  state: Pick<AppLinkState, "status" | "whatsapp" | "canSend" | "mobile">;
  /** Called with the updated state after the ERP confirmed a send. */
  onSent: (next: AppLinkState) => void;
  /** Called when the ERP says the picture changed (already on the app, link not set up). */
  onStale?: () => void;
  /** Button text; defaults to Send / Resend by status. */
  labelKey?: PlainUiLabelKey;
};

/**
 * Send or resend the app link by WhatsApp (ADM-016). Drawn only for a patient who has no app
 * user. A patient never asked about WhatsApp needs the "agreed" tick first; one who said no
 * in the app cannot be overridden. Nothing is shown as sent until the ERP answers.
 */
export default function SendAppLink({
  labelKey,
  onSent,
  onStale,
  patientId,
  state,
}: Props) {
  const { getUiLabel } = useUiLabels();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = useRef<string | null>(null);

  if (state.status === "signed_up" || !state.canSend) return null;
  const declined = state.whatsapp === false;

  const send = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    key.current ??= crypto.randomUUID();
    try {
      const { data } = await apiRequest<AppLinkState>(
        `/api/patients/${encodeURIComponent(patientId)}/app-link`,
        {
          method: "POST",
          headers: { "Idempotency-Key": key.current },
          body: state.whatsapp === null ? { patientAgreed: agreed } : {},
        },
      );
      key.current = null;
      setOpen(false);
      setAgreed(false);
      toast({
        message: getUiLabel("ADMIN_APP_LINK_SENT_TOAST", {
          mobile: data.mobile ?? state.mobile ?? "",
        }),
        tone: "success",
      });
      onSent(data);
    } catch (failure) {
      const { code, details, retryAfterSeconds } = failure as {
        code?: string;
        details?: { fields?: Record<string, string>; retryIn?: number };
        retryAfterSeconds?: number;
      };
      // Anything the ERP refused sent nothing, so the next try may use a fresh key.
      if (code) key.current = null;
      if (code === "rate_limited") {
        const wait = waitParts(details?.retryIn ?? retryAfterSeconds ?? 3600);
        setError(
          getUiLabel("ADMIN_APP_LINK_RATE_LIMIT_ERROR", {
            time: getUiLabel(
              wait.unit === "minutes"
                ? "ADMIN_APP_LINK_TIME_MINUTES"
                : "ADMIN_APP_LINK_TIME_HOURS",
              { n: wait.n },
            ),
          }),
        );
      } else if (code === "conflict") {
        setError(getUiLabel("ADMIN_APP_LINK_CONFLICT_ERROR"));
        setOpen(false);
        onStale?.();
      } else if (details?.fields?.patient) {
        setError(getUiLabel("ADMIN_APP_LINK_NOT_SET_UP_ERROR"));
        setOpen(false);
        onStale?.();
      } else if (details?.fields?.patientAgreed === "declined") {
        setError(getUiLabel("ADMIN_APP_LINK_DECLINED_HELPER"));
        setOpen(false);
        onStale?.();
      } else if (details?.fields?.patientAgreed) {
        setError(getUiLabel("ADMIN_APP_LINK_NOT_AGREED_ERROR"));
      } else {
        setError(getUiLabel("ADMIN_APP_LINK_GENERIC_ERROR"));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid justify-items-start gap-1">
      <LabelButton
        disabled={declined || busy}
        isLoading={busy && !open}
        labelKey={
          labelKey ??
          (state.status === "invited"
            ? "ADMIN_APP_LINK_RESEND_BUTTON"
            : "ADMIN_APP_LINK_SEND_BUTTON")
        }
        onClick={() => {
          setError(null);
          if (state.whatsapp === null) setOpen(true);
          else void send();
        }}
        variant="outline"
      />
      {declined ? (
        <p className="text-xs text-muted-foreground">
          {getUiLabel("ADMIN_APP_LINK_DECLINED_HELPER")}
        </p>
      ) : null}
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <Dialog
        footer={
          <div className="flex gap-2">
            <LabelButton
              disabled={busy}
              labelKey="COMMON_BUTTON_CANCEL"
              onClick={() => setOpen(false)}
              variant="outline"
            />
            <LabelButton
              disabled={!agreed}
              isLoading={busy}
              labelKey="ADMIN_APP_LINK_DIALOG_SEND_BUTTON"
              onClick={() => void send()}
            />
          </div>
        }
        onOpenChange={(next) => {
          if (!next && !busy) setOpen(false);
        }}
        open={open}
        title={getUiLabel("ADMIN_APP_LINK_DIALOG_TITLE")}
      >
        <Checkbox
          checked={agreed}
          label={getUiLabel("ADMIN_APP_LINK_AGREED_LABEL")}
          onChange={(e) => setAgreed(e.target.checked)}
        />
        {error ? (
          <p className="mt-2 text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </Dialog>
    </div>
  );
}
