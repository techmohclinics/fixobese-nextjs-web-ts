"use client";

import { useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { clockTime, formatFullDay } from "@/lib/appointments";
import type { Booked, Practitioner } from "@/lib/booking";
import { refusalText } from "@/components/appointments/refusal";
import { useAttemptKey } from "@/components/appointments/appointment-actions";
import type { TimeChoice } from "@/components/appointments/book-step-time";
import LabelButton from "@/components/ui/label-button";

const UNKNOWN_OUTCOME = ["network", "timeout", "server", "unknown"];

export type BookingSummaryData = {
  patientId: string;
  clinicId: string;
  clinicName: string;
  practitioner: Practitioner;
  /** The tile's name, shown as what the booking uses. */
  serviceName: string;
  time: TimeChoice;
};

/**
 * The summary and "Confirm booking" (ADM-063). One Idempotency-Key per attempt: kept after a
 * network failure so a retry never books twice, dropped after a refusal. The booked screen
 * is shown only after the ERP answered with the appointment.
 */
export function BookSummary({
  data,
  onBooked,
  onRefused,
}: {
  data: BookingSummaryData;
  onBooked: (booked: Booked) => void;
  /** The ERP refused for a reason fixed by choosing another time (slot taken, no dietitian). */
  onRefused: (text: string) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const attempt = useAttemptKey();
  const { time, practitioner } = data;
  const online = time.mode === "online";
  const hours = online ? 1 : 24;

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const { data: booked } = await apiRequest<Booked>(
        "/api/scheduling/book",
        {
          method: "POST",
          headers: { "Idempotency-Key": attempt.get() },
          body: {
            patient: data.patientId,
            clinic: data.clinicId,
            practitioner: practitioner.id,
            appointmentType: time.typeId,
            mode: time.mode,
            startsAt: time.startsAt,
            ...(time.dietitianTypeId
              ? { nutritionistType: time.dietitianTypeId }
              : {}),
          },
        },
      );
      attempt.reset();
      onBooked(booked);
    } catch (failure) {
      const code = (failure as { code?: string }).code;
      const text = refusalText(failure, t);
      // A definite refusal ends the attempt; a lost answer (network, timeout, server) keeps the key.
      if (!UNKNOWN_OUTCOME.includes((failure as { kind?: string }).kind ?? ""))
        attempt.reset();
      if (text && (code === "slot_taken" || code === "no_nutritionist"))
        onRefused(text);
      else setError(text ?? t(errorToLabelKey(failure)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-3">
      <h3 className="text-base font-semibold">
        {t("ADMIN_BOOK_SUMMARY_TITLE")}
      </h3>
      <dl className="grid gap-2 text-sm">
        <div>
          <dt className="font-medium">
            {t("ADMIN_BOOK_SUMMARY_APPOINTMENTS_LABEL")}
          </dt>
          <dd>
            {t("ADMIN_BOOK_SUMMARY_VISIT_ROW", {
              time: clockTime(time.startsAt),
              practitioner: practitioner.name,
            })}
          </dd>
          {time.paired ? (
            <dd>
              {t("ADMIN_BOOK_SUMMARY_VISIT_ROW", {
                time: clockTime(time.paired.startsAt),
                practitioner: time.paired.name,
              })}
            </dd>
          ) : null}
        </div>
        <div>
          <dt className="font-medium">{t("ADMIN_BOOK_SUMMARY_DATE_LABEL")}</dt>
          <dd>{formatFullDay(time.startsAt)}</dd>
        </div>
        <div>
          <dt className="font-medium">
            {online
              ? t("ADMIN_BOOK_SUMMARY_VIDEO_LABEL")
              : t("ADMIN_BOOK_SUMMARY_CLINIC_LABEL")}
          </dt>
          <dd>
            {online
              ? t("ADMIN_BOOK_SUMMARY_LINK_ADDED_BY_CLINIC")
              : data.clinicName}
          </dd>
        </div>
        <div>
          <dt className="font-medium">{t("ADMIN_BOOK_SUMMARY_USES_LABEL")}</dt>
          <dd>{data.serviceName}</dd>
        </div>
      </dl>
      {time.paired ? (
        <p className="text-sm text-muted-foreground">
          {t("ADMIN_BOOK_SUMMARY_NOTE_NUTRITIONIST")}
        </p>
      ) : null}
      <p className="text-sm text-muted-foreground">
        {online
          ? t("ADMIN_BOOK_SUMMARY_NOTE_WINDOW_ONLINE", { hours })
          : t("ADMIN_BOOK_SUMMARY_NOTE_WINDOW", { hours })}
      </p>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <div>
        <LabelButton
          disabled={busy}
          labelKey="ADMIN_BOOK_CONFIRM_BUTTON"
          onClick={() => void confirm()}
          type="button"
        />
      </div>
    </div>
  );
}

/** The booked screen (ADM-063): shown after the ERP returned the appointment. */
export function BookedScreen({
  booked,
  onAddLink,
  onDone,
  onViewDetails,
}: {
  booked: Booked;
  onDone: () => void;
  /** Opens the details dialog (ADM-055); the button is hidden when not given. */
  onViewDetails?: (id: string) => void;
  /** Opens the meeting-link dialog (ADM-072) for the online visit. */
  onAddLink?: (id: string) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  return (
    <div className="grid gap-3">
      <h3 className="text-base font-semibold">
        {t("ADMIN_BOOK_BOOKED_TITLE", { date: formatFullDay(booked.startsAt) })}
      </h3>
      <ul className="grid gap-1 text-sm">
        {[booked, ...(booked.paired ? [booked.paired] : [])].map((v) => (
          <li key={v.id}>
            {t("ADMIN_BOOK_SUMMARY_VISIT_ROW", {
              time: clockTime(v.startsAt),
              practitioner: v.practitioner ?? "",
            })}
          </li>
        ))}
      </ul>
      <p className="text-sm">
        {booked.paired
          ? t("ADMIN_BOOK_BOOKED_PAIRED")
          : t("ADMIN_BOOK_BOOKED_SINGLE")}
      </p>
      {booked.online ? (
        <p className="text-sm">{t("ADMIN_BOOK_BOOKED_ONLINE_NOTE")}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {booked.online && onAddLink ? (
          <LabelButton
            labelKey="ADMIN_BOOK_ADD_LINK_BUTTON"
            onClick={() => onAddLink(booked.id)}
            type="button"
          />
        ) : null}
        {onViewDetails ? (
          <LabelButton
            labelKey="ADMIN_BOOK_VIEW_DETAILS_BUTTON"
            onClick={() => onViewDetails(booked.id)}
            type="button"
            variant="outline"
          />
        ) : null}
        <LabelButton
          labelKey="ADMIN_BOOK_DONE_BUTTON"
          onClick={onDone}
          type="button"
          variant={booked.online || onViewDetails ? "outline" : "default"}
        />
      </div>
    </div>
  );
}
