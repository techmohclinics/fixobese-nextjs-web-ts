"use client";

import { useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { CLOSE_NOTE_MAX, type SessionRequest } from "@/lib/session-requests";
import { useToast } from "@/providers/toast-provider";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";
import Textarea from "@/components/ui/textarea";

/**
 * Row actions of an open request (ADM-089): Mark contacted, Mark session booked and Close
 * with a note. Each press is one call with its own Idempotency-Key; a second press while one
 * is running does nothing. The row changes only from the ERP's answer.
 */
export default function TrainerRequestActions({
  onChanged,
  onRefused,
  request,
}: {
  request: SessionRequest;
  onChanged: (next: SessionRequest) => void;
  /** The ERP refused (for example already closed by someone else): the screen shows why and reloads. */
  onRefused: (failure: unknown) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState(false);
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const key = useRef<string | null>(null);
  const base = `/api/session-requests/${encodeURIComponent(request.id)}`;
  const clean = note.trim();
  const noteBad = clean === "" || clean.length > CLOSE_NOTE_MAX;

  const send = async (
    path: "contacted" | "booked" | "close",
    body: unknown,
    done: string,
  ) => {
    if (busy) return false;
    setBusy(true);
    key.current ??= crypto.randomUUID();
    try {
      const { data } = await apiRequest<SessionRequest>(`${base}/${path}`, {
        method: "POST",
        headers: { "Idempotency-Key": key.current },
        body,
      });
      key.current = null;
      toast({
        message: t(done as "ADMIN_TRAINER_REQUESTS_CLOSED_TOAST"),
        tone: "success",
      });
      onChanged(data);
      return true;
    } catch (failure) {
      key.current = null;
      onRefused(failure);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const close = async () => {
    setTried(true);
    if (noteBad) return;
    await send("close", { note: clean }, "ADMIN_TRAINER_REQUESTS_CLOSED_TOAST");
    // A refusal is shown by the screen, which also reloads the row.
    setClosing(false);
  };

  return (
    <span className="flex flex-wrap gap-2">
      <LabelButton
        aria-label={`${t("ADMIN_TRAINER_REQUESTS_BOOK_BUTTON")} ${request.patientName}`}
        disabled={busy}
        labelKey="ADMIN_TRAINER_REQUESTS_BOOK_BUTTON"
        onClick={() =>
          void send("booked", {}, "ADMIN_TRAINER_REQUESTS_BOOKED_TOAST")
        }
        type="button"
        variant="outline"
      />
      {request.status === "New" ? (
        <LabelButton
          aria-label={`${t("ADMIN_TRAINER_REQUESTS_CONTACTED_BUTTON")} ${request.patientName}`}
          disabled={busy}
          labelKey="ADMIN_TRAINER_REQUESTS_CONTACTED_BUTTON"
          onClick={() =>
            void send("contacted", {}, "ADMIN_TRAINER_REQUESTS_CONTACTED_TOAST")
          }
          type="button"
          variant="outline"
        />
      ) : null}
      <LabelButton
        aria-label={`${t("ADMIN_TRAINER_REQUESTS_CLOSE_BUTTON")} ${request.patientName}`}
        disabled={busy}
        labelKey="ADMIN_TRAINER_REQUESTS_CLOSE_BUTTON"
        onClick={() => {
          setNote("");
          setTried(false);
          setClosing(true);
        }}
        type="button"
        variant="outline"
      />
      {closing ? (
        <Dialog
          footer={
            <>
              <LabelButton
                disabled={busy}
                labelKey="COMMON_BUTTON_CANCEL"
                onClick={() => setClosing(false)}
                type="button"
                variant="outline"
              />
              <LabelButton
                disabled={busy}
                isLoading={busy}
                labelKey="ADMIN_TRAINER_REQUESTS_CLOSE_SAVE_BUTTON"
                onClick={() => void close()}
                type="button"
              />
            </>
          }
          onOpenChange={(next) => {
            if (!next && !busy) setClosing(false);
          }}
          open
          title={t("ADMIN_TRAINER_REQUESTS_CLOSE_TITLE")}
        >
          <div className="grid gap-2">
            <label className="font-medium" htmlFor={`close-${request.id}`}>
              {t("ADMIN_TRAINER_REQUESTS_CLOSE_NOTE_LABEL")}
            </label>
            <Textarea
              aria-invalid={tried && noteBad ? true : undefined}
              id={`close-${request.id}`}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t("ADMIN_TRAINER_REQUESTS_CLOSE_NOTE_LABEL")}
              value={note}
            />
            {tried && noteBad ? (
              <p className="text-sm text-destructive" role="alert">
                {t("ADMIN_TRAINER_REQUESTS_CLOSE_NOTE_ERROR")}
              </p>
            ) : null}
          </div>
        </Dialog>
      ) : null}
    </span>
  );
}
