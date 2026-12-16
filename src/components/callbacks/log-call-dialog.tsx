"use client";

import { useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { formatWhen } from "@/lib/appointments";
import {
  CALL_OUTCOMES,
  type Callback,
  type CallbackDetail,
} from "@/lib/callbacks";
import type { PlainUiLabelKey } from "@/types";
import { refusalText } from "@/components/appointments/refusal";
import { useToast } from "@/providers/toast-provider";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";
import Radio from "@/components/ui/radio";
import Textarea from "@/components/ui/textarea";

const OUTCOME_LABEL: Record<(typeof CALL_OUTCOMES)[number], PlainUiLabelKey> = {
  [CALL_OUTCOMES[0]]: "ADMIN_LOGCALL_OUTCOME_REACHED",
  [CALL_OUTCOMES[1]]: "ADMIN_LOGCALL_OUTCOME_NO_ANSWER",
  [CALL_OUTCOMES[2]]: "ADMIN_LOGCALL_OUTCOME_CALL_LATER",
  [CALL_OUTCOMES[3]]: "ADMIN_LOGCALL_OUTCOME_NOT_INTERESTED",
};

/**
 * Log call (ADM-068): an outcome (required) and a note, with the earlier calls listed. The
 * status changes only after the ERP confirmed. The hand-off to booking a session after
 * "Reached" waits for ADM-069.
 */
export default function LogCallDialog({
  callback,
  onClose,
  onDone,
  onRefused,
}: {
  callback: Callback;
  onClose: () => void;
  onDone: (updated: CallbackDetail, outcome: string) => void;
  /** The request is no longer open (or not found); the caller reloads the list. */
  onRefused: () => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const [history, setHistory] = useState<CallbackDetail["callLog"] | null>(
    null,
  );
  const [outcome, setOutcome] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noteError, setNoteError] = useState(false);
  const key = useRef<string | null>(null);

  useEffect(() => {
    let live = true;
    apiRequest<CallbackDetail>(
      `/api/callbacks/${encodeURIComponent(callback.id)}`,
    )
      .then(({ data }) => live && setHistory(data.callLog))
      .catch(() => live && setHistory([]));
    return () => {
      live = false;
    };
  }, [callback.id]);

  const tooLong = note.trim().length > 300;
  const save = async () => {
    if (!outcome || tooLong || busy) return;
    setBusy(true);
    setError(null);
    setNoteError(false);
    try {
      key.current ??= crypto.randomUUID();
      const { data } = await apiRequest<CallbackDetail>(
        `/api/callbacks/${encodeURIComponent(callback.id)}/log-call`,
        {
          method: "POST",
          headers: { "Idempotency-Key": key.current },
          body: { outcome, note: note.trim() || null },
        },
      );
      key.current = null;
      toast({ message: t("ADMIN_LOGCALL_SAVED_TOAST"), tone: "success" });
      onDone(data, outcome);
    } catch (failure) {
      const { code, details } = failure as {
        code?: string;
        details?: { fields?: string[] };
      };
      if (code) key.current = null;
      if (code === "validation_error" && details?.fields?.includes("note")) {
        setNoteError(true);
        return;
      }
      const text = refusalText(failure, t);
      if (text) {
        setError(text);
        if (code === "callback_not_open" || code === "not_found") onRefused();
      } else if (code === "not_found") {
        setError(t(errorToLabelKey(failure)));
        onRefused();
      } else setError(t(errorToLabelKey(failure)));
    } finally {
      setBusy(false);
    }
  };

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
            disabled={!outcome || tooLong}
            isLoading={busy}
            labelKey="COMMON_BUTTON_SAVE"
            onClick={() => void save()}
            type="button"
          />
        </>
      }
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
      open
      title={`${t("ADMIN_LOGCALL_TITLE")} · ${callback.name}`}
    >
      <div className="grid gap-4">
        <fieldset className="grid gap-2">
          <legend className="font-medium">
            {t("ADMIN_LOGCALL_OUTCOME_LABEL")}
          </legend>
          {CALL_OUTCOMES.map((o) => (
            <Radio
              checked={outcome === o}
              disabled={busy}
              key={o}
              label={t(OUTCOME_LABEL[o])}
              name="outcome"
              onChange={() => {
                setOutcome(o);
                key.current = null;
              }}
            />
          ))}
        </fieldset>
        <label className="grid gap-1">
          <span className="font-medium">{t("ADMIN_LOGCALL_NOTE_LABEL")}</span>
          <Textarea
            aria-invalid={tooLong || noteError}
            disabled={busy}
            onChange={(e) => {
              setNote(e.target.value);
              setNoteError(false);
              key.current = null;
            }}
            placeholder={t("ADMIN_LOGCALL_NOTE_PLACEHOLDER")}
            rows={3}
            value={note}
          />
        </label>
        <span
          className={
            tooLong || noteError
              ? "text-sm text-destructive"
              : "text-sm text-muted-foreground"
          }
        >
          {tooLong || noteError
            ? t("ADMIN_CALLBACK_NOTE_ERROR")
            : t("ADMIN_CALLBACK_NOTE_HELPER")}
        </span>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <section className="grid gap-1">
          <h3 className="font-medium">{t("ADMIN_LOGCALL_PREVIOUS_TITLE")}</h3>
          {history === null ? (
            <div aria-busy="true" className="min-h-6" />
          ) : history.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("ADMIN_LOGCALL_PREVIOUS_EMPTY")}
            </p>
          ) : (
            <ul className="grid gap-1 text-sm">
              {history.map((l, i) => (
                <li key={`${l.calledAt}-${i}`}>
                  {formatWhen(l.calledAt)} · {l.outcome}
                  {l.note ? ` — ${l.note}` : ""} · {t("ADMIN_LOGCALL_BY_STAFF")}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Dialog>
  );
}
