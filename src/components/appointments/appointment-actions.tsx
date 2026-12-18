"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import {
  CANCEL_REASONS,
  clockTime,
  formatWhen,
  type ApptDetail,
  type FreeDays,
  type FreeSlots,
} from "@/lib/appointments";
import type { PlainUiLabelKey } from "@/types";
import { cn } from "@/lib/utils";
import { refusalText } from "@/components/appointments/refusal";
import LabelButton from "@/components/ui/label-button";
import Select from "@/components/ui/select";

const REASON_LABEL: Record<(typeof CANCEL_REASONS)[number], PlainUiLabelKey> = {
  "Something came up": "ADMIN_CANCEL_REASON_CAME_UP",
  "I want a different time": "ADMIN_CANCEL_REASON_DIFFERENT_TIME",
  "I no longer need it": "ADMIN_CANCEL_REASON_NO_NEED",
  "Any other reason": "ADMIN_CANCEL_REASON_OTHER",
  "Doctor unavailable": "ADMIN_CANCEL_REASON_DOCTOR_UNAVAILABLE",
  "Clinic closed that day": "ADMIN_CANCEL_REASON_CLINIC_CLOSED",
};

type PanelProps = {
  visit: ApptDetail;
  onBack: () => void;
  /** The ERP confirmed the change; `note` is a sentence about a paired visit, if any. */
  onDone: (note: string | null) => void;
  /** The ERP refused; the parent shows the text and reads the visit again. */
  onRefused: (text: string) => void;
};

const dayName = (date: string) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));

/** One Idempotency-Key per attempt: kept on a network failure, dropped after a refusal. */
export const useAttemptKey = () => {
  const key = useRef<string | null>(null);
  return {
    get: () => (key.current ??= crypto.randomUUID()),
    reset: () => {
      key.current = null;
    },
  };
};

/**
 * After a failed save: the outcome is unknown for a network failure, a timeout or a server error,
 * so the same Idempotency-Key must be sent again (the visit may already be changed). A definite
 * refusal ends the attempt and the next one gets a new key.
 */
const UNKNOWN_OUTCOME = ["network", "timeout", "server", "unknown"];
export const outcomeUnknown = (failure: unknown) =>
  UNKNOWN_OUTCOME.includes((failure as { kind?: string }).kind ?? "");

/**
 * Change date or time (ADM-064): the practitioner's next open days and the free times of
 * the chosen day, from the ERP. The visit keeps its doctor, mode and type; staff may
 * change it at any time, also inside the patient's window.
 */
export function MovePanel({ onBack, onDone, onRefused, visit }: PanelProps) {
  const { getUiLabel: t } = useUiLabels();
  const [days, setDays] = useState<FreeDays | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [slots, setSlots] = useState<FreeSlots | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const attempt = useAttemptKey();
  const base = {
    clinic: visit.clinicId,
    practitioner: visit.practitionerId,
    type: visit.appointmentType,
    mode: visit.online ? "online" : "in_person",
    patient: visit.patient.id,
  };

  const loadDays = useCallback(async () => {
    setFailed(false);
    try {
      const { data } = await apiRequest<FreeDays>("/api/scheduling/free-days", {
        params: base,
      });
      setDays(data);
      setDay(
        (current) =>
          current ??
          data.nextDay ??
          data.days.find((d) => d.free)?.date ??
          data.days[0]?.date ??
          null,
      );
    } catch {
      setFailed(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visit.id]);
  useEffect(() => {
    const go = setTimeout(() => void loadDays(), 0);
    return () => clearTimeout(go);
  }, [loadDays]);

  useEffect(() => {
    if (!day) return;
    let live = true;
    const go = setTimeout(() => {
      setSlots(null);
      apiRequest<FreeSlots>("/api/scheduling/free-slots", {
        params: { ...base, day },
      })
        .then(({ data }) => live && setSlots(data))
        .catch(() => live && setFailed(true));
    }, 0);
    return () => {
      live = false;
      clearTimeout(go);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, visit.id]);

  const confirm = async () => {
    if (!chosen || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { data } = await apiRequest<{
        pairedCancelled: boolean;
        rebooked: boolean;
      }>(`/api/appointments/${encodeURIComponent(visit.id)}/move`, {
        method: "POST",
        headers: { "Idempotency-Key": attempt.get() },
        body: { startsAt: chosen },
      });
      attempt.reset();
      onDone(
        data.rebooked
          ? t("ADMIN_MOVE_PAIRED_REBOOKED")
          : data.pairedCancelled
            ? t("ADMIN_MOVE_PAIRED_CANCELLED")
            : null,
      );
    } catch (failure) {
      const text = refusalText(failure, t);
      if (!outcomeUnknown(failure)) attempt.reset();
      if (text) onRefused(text);
      else setError(t(errorToLabelKey(failure)));
    } finally {
      setBusy(false);
    }
  };

  const window = visit.canChange;
  return (
    <section className="grid gap-3 rounded-lg border p-3">
      <h3 className="font-semibold">{t("ADMIN_MOVE_TITLE")}</h3>
      <p>
        {t("ADMIN_MOVE_CURRENTLY", { datetime: formatWhen(visit.startsAt) })}
      </p>
      <p className="text-muted-foreground">
        {window?.state === "until" && window.until
          ? t("ADMIN_MOVE_WINDOW_OPEN", { datetime: formatWhen(window.until) })
          : t("ADMIN_MOVE_WINDOW_CLOSED", { hours: visit.online ? 1 : 24 })}
      </p>
      {visit.sameVisit ? <p>{t("ADMIN_MOVE_NUTRITIONIST_NOTE")}</p> : null}
      {visit.online ? <p>{t("ADMIN_MOVE_ONLINE_NOTE")}</p> : null}

      {failed ? (
        <div className="grid justify-items-start gap-2" role="alert">
          <p className="text-destructive">{t("ADMIN_MOVE_LOAD_ERROR")}</p>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => {
              setDays(null);
              setDay(null);
              void loadDays();
            }}
            variant="outline"
          />
        </div>
      ) : !days ? (
        <div aria-busy="true" className="min-h-16" />
      ) : (
        <>
          <ul
            aria-label={t("ADMIN_MOVE_DAYS_ARIA")}
            className="flex flex-wrap gap-1"
          >
            {days.days.map((d) => (
              <li key={d.date}>
                <button
                  aria-label={`${dayName(d.date)} ${Number(d.date.slice(8))}`}
                  aria-pressed={d.date === day}
                  className={cn(
                    "grid min-w-12 justify-items-center rounded-md border px-2 py-1 text-sm disabled:opacity-40",
                    d.date === day
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted",
                  )}
                  disabled={!d.free}
                  onClick={() => {
                    setDay(d.date);
                    setChosen(null);
                    attempt.reset();
                  }}
                  type="button"
                >
                  <span className="text-xs">{dayName(d.date)}</span>
                  <span>{Number(d.date.slice(8))}</span>
                </button>
              </li>
            ))}
          </ul>
          {day ? (
            <div className="grid gap-2">
              <h4 className="text-sm font-medium">
                {t("ADMIN_MOVE_AVAILABLE_ON", {
                  day: `${dayName(day)} ${Number(day.slice(8))}`,
                })}
              </h4>
              {!slots ? (
                <div aria-busy="true" className="min-h-10" />
              ) : slots.slots.length === 0 ? (
                <p className="text-muted-foreground">
                  {t("ADMIN_MOVE_NO_SLOTS")}
                </p>
              ) : (
                <ul
                  aria-label={t("ADMIN_MOVE_SLOTS_ARIA")}
                  className="flex flex-wrap gap-1"
                >
                  {slots.slots.map((s) => (
                    <li key={s.startsAt}>
                      <button
                        aria-pressed={chosen === s.startsAt}
                        className={cn(
                          "rounded-md border px-3 py-1 text-sm disabled:opacity-40",
                          chosen === s.startsAt
                            ? "bg-primary text-primary-foreground"
                            : "hover:bg-muted",
                        )}
                        disabled={!s.free || s.startsAt === visit.startsAt}
                        onClick={() => {
                          setChosen(s.startsAt);
                          attempt.reset();
                        }}
                        type="button"
                      >
                        {clockTime(s.startsAt)}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </>
      )}

      {error ? (
        <p className="text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <LabelButton
          disabled={!chosen}
          isLoading={busy}
          labelKey="ADMIN_MOVE_CONFIRM_BUTTON"
          onClick={() => void confirm()}
          type="button"
        />
        <LabelButton
          disabled={busy}
          labelKey="ADMIN_MOVE_BACK_BUTTON"
          onClick={onBack}
          type="button"
          variant="outline"
        />
      </div>
    </section>
  );
}

/**
 * Cancel appointment (ADM-065): an optional reason, a sentence about what else is cancelled,
 * Cancel appointment and Keep it. Shown as cancelled only after the ERP has confirmed it.
 */
export function CancelPanel({ onBack, onDone, onRefused, visit }: PanelProps) {
  const { getUiLabel: t } = useUiLabels();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const attempt = useAttemptKey();

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(
        `/api/appointments/${encodeURIComponent(visit.id)}/cancel`,
        {
          method: "POST",
          headers: { "Idempotency-Key": attempt.get() },
          body: reason ? { reason } : {},
        },
      );
      attempt.reset();
      onDone(null);
    } catch (failure) {
      const text = refusalText(failure, t);
      if (!outcomeUnknown(failure)) attempt.reset();
      if (text) onRefused(text);
      else setError(t(errorToLabelKey(failure)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="grid gap-3 rounded-lg border p-3">
      <h3 className="font-semibold">{t("ADMIN_CANCEL_TITLE")}</h3>
      <p>{t("ADMIN_CANCEL_BACK_TO_PACKAGE")}</p>
      {visit.sameVisit ? (
        <p>
          {t("ADMIN_CANCEL_PAIRED_NOTE", {
            time: clockTime(visit.sameVisit.startsAt),
          })}
        </p>
      ) : null}
      <label className="grid gap-1">
        <span className="font-medium">{t("ADMIN_CANCEL_REASON_LABEL")}</span>
        <Select
          disabled={busy}
          onChange={(e) => {
            setReason(e.target.value);
            attempt.reset();
          }}
          value={reason}
        >
          <option value="">{t("ADMIN_CANCEL_REASON_NONE")}</option>
          {CANCEL_REASONS.map((r) => (
            <option key={r} value={r}>
              {t(REASON_LABEL[r])}
            </option>
          ))}
        </Select>
      </label>
      {error ? (
        <p className="text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <LabelButton
          isLoading={busy}
          labelKey="ADMIN_CANCEL_CONFIRM_BUTTON"
          onClick={() => void confirm()}
          type="button"
          variant="destructive"
        />
        <LabelButton
          disabled={busy}
          labelKey="ADMIN_CANCEL_KEEP_BUTTON"
          onClick={onBack}
          type="button"
          variant="outline"
        />
      </div>
    </section>
  );
}
