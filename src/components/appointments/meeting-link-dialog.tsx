"use client";

import { useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { isMeetingLink } from "@/lib/appointments";
import { refusalText } from "@/components/appointments/refusal";
import { useToast } from "@/providers/toast-provider";
import Dialog from "@/components/ui/dialog";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";

export type LinkMode = "save" | "remove";

/**
 * Add, change or remove the meeting link of one online visit (ADM-072). The link is pasted,
 * checked here for the obvious mistakes, and saved with one Idempotency-Key per attempt.
 * The dialog closes only after the ERP confirmed; `onDone` then reloads the list.
 */
export default function MeetingLinkDialog({
  appointmentId,
  mode,
  onClose,
  onDone,
  onRefused,
  update = false,
}: {
  appointmentId: string;
  mode: LinkMode;
  /** True when the visit already has a link (the button reads "Update link"). */
  update?: boolean;
  onClose: () => void;
  onDone: () => void;
  /** The ERP refused for a reason that changes the visit; the caller refreshes. */
  onRefused?: (text: string) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const [link, setLink] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState(false);
  const key = useRef<string | null>(null);

  const invalid = mode === "save" && !isMeetingLink(link);
  const send = async () => {
    if (busy || invalid) return;
    setBusy(true);
    setError(null);
    setFieldError(false);
    try {
      key.current ??= crypto.randomUUID();
      const { data } = await apiRequest<{ changed: boolean }>(
        `/api/appointments/${encodeURIComponent(appointmentId)}/meeting-link`,
        {
          method: "POST",
          headers: { "Idempotency-Key": key.current },
          body: { link: mode === "remove" ? null : link.trim() },
        },
      );
      key.current = null;
      if (!data.changed) {
        setError(t("ADMIN_VISITLINKS_NO_CHANGES"));
        return;
      }
      toast({
        message: t(
          mode === "remove"
            ? "ADMIN_VISITLINKS_REMOVED_TOAST"
            : "ADMIN_VISITLINKS_SAVED_TOAST",
        ),
        tone: "success",
      });
      onDone();
    } catch (failure) {
      const { code } = failure as { code?: string };
      if (code) key.current = null;
      if (code === "validation_error") {
        setFieldError(true);
        return;
      }
      const text = refusalText(failure, t);
      if (text) onRefused?.(text);
      if (text) setError(text);
      else setError(t(errorToLabelKey(failure)));
    } finally {
      setBusy(false);
    }
  };

  const showError = fieldError || (touched && invalid && link !== "");
  return (
    <Dialog
      footer={
        <>
          <LabelButton
            disabled={busy}
            labelKey="COMMON_BUTTON_CANCEL"
            onClick={onClose}
            type="button"
            variant="outline"
          />
          <LabelButton
            disabled={invalid}
            isLoading={busy}
            labelKey={
              mode === "remove"
                ? "ADMIN_VISITLINKS_REMOVE_BUTTON"
                : "ADMIN_VISITLINKS_SAVE_BUTTON"
            }
            onClick={() => void send()}
            type="button"
            variant={mode === "remove" ? "destructive" : "default"}
          />
        </>
      }
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
      open
      role={mode === "remove" ? "alertdialog" : "dialog"}
      title={t(
        mode === "remove"
          ? "ADMIN_VISITLINKS_REMOVE_TITLE"
          : update
            ? "ADMIN_VISITLINKS_UPDATE_BUTTON"
            : "ADMIN_VISITLINKS_ADD_BUTTON",
      )}
    >
      {mode === "remove" ? (
        <p>{t("ADMIN_VISITLINKS_REMOVE_BODY")}</p>
      ) : (
        <div className="grid gap-2">
          <label className="grid gap-1">
            <span className="font-medium">
              {t("ADMIN_VISITLINKS_LINK_LABEL")}
            </span>
            <Input
              aria-invalid={showError}
              autoFocus
              disabled={busy}
              onBlur={() => setTouched(true)}
              onChange={(e) => {
                setLink(e.target.value);
                setFieldError(false);
                key.current = null;
              }}
              placeholder={t("ADMIN_VISITLINKS_LINK_PLACEHOLDER")}
              value={link}
            />
          </label>
          <p className="text-sm text-muted-foreground">
            {t("ADMIN_VISITLINKS_LINK_HELPER")}
          </p>
          {showError ? (
            <p className="text-sm text-destructive" role="alert">
              {t("ADMIN_VISITLINKS_LINK_ERROR")}
            </p>
          ) : null}
        </div>
      )}
      {error ? (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </Dialog>
  );
}
