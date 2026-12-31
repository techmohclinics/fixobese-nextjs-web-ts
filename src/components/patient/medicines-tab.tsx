"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "@/components/ui/app-link";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { addDays } from "@/lib/medicine/dates";
import {
  DATE_PARAM,
  clinicDateIso,
  type MedicineSchedule,
  type MedicineSummary,
} from "@/lib/patient";
import { Card } from "@/components/ui/card";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import DoseHistory from "@/components/patient/dose-history";
import PdfViewer from "@/components/ui/pdf-viewer";
import { SkeletonBlock } from "@/components/ui/skeleton-variants";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const day = (iso: string) =>
  `${iso.slice(8, 10)} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
const dayYear = (iso: string) => `${day(iso)} ${iso.slice(0, 4)}`;

type Props = {
  patientId: string;
  /** Portal-owned "Prescribe" button; only the Endocrinologist passes it. */
  medicinesTabActions?: ReactNode;
  /** Names the patient in the Prescribe button's aria-label (END-009). */
  patientName?: string;
  today?: () => string;
};

function useLoad<T>(url: string) {
  const [state, setState] = useState<{
    url: string;
    data?: T;
    error?: unknown;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    apiRequest<T>(url)
      .then((r) => live && setState({ url, data: r.data }))
      .catch((error) => live && setState({ url, error }));
    return () => {
      live = false;
    };
  }, [url, attempt]);
  const current = state?.url === url ? state : null;
  return {
    data: current?.data,
    error: current?.error,
    loading: !current,
    retry: useCallback(() => setAttempt((n) => n + 1), []),
  };
}

/**
 * Medicines tab (SHR-009): Summary and Schedule, read only. The ERP computes the
 * ongoing list, next dose, ending soon and the per-day schedule (it allows any
 * date, past or future), so this tab only shows them. Dose history is SHR-009b.
 */
export default function MedicinesTab({
  medicinesTabActions,
  patientName,
  patientId,
  today = () => clinicDateIso(new Date()),
}: Props) {
  const { getUiLabel } = useUiLabels();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const base = `/api/patients/${encodeURIComponent(patientId)}/medicines`;
  const now = today();
  const param = search.get("date");
  const date = param && DATE_PARAM.test(param) ? param : now;
  const summary = useLoad<MedicineSummary>(`${base}/summary`);
  const schedule = useLoad<MedicineSchedule>(
    `${base}/day?date=${encodeURIComponent(date)}`,
  );
  const [pdf, setPdf] = useState(false);

  const goTo = (next: string) => {
    const query = new URLSearchParams(search.toString());
    if (next === now) query.delete("date");
    else query.set("date", next);
    const qs = query.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const errorBlock = (error: unknown, retry: () => void) => (
    <div className="grid justify-items-start gap-2" role="alert">
      <p className="text-sm text-destructive">
        {getUiLabel(errorToLabelKey(error))}
      </p>
      <LabelButton
        labelKey="COMMON_BUTTON_TRY_AGAIN"
        onClick={retry}
        variant="outline"
      />
    </div>
  );

  const none = getUiLabel("MEDICINE_SUMMARY_NONE_LABEL");
  const s = summary.data;
  const noMedicines = s && s.ongoing.length === 0 && !s.lastPrescription;
  const dash = getUiLabel("PATIENT_VALUE_NONE_LABEL");

  const row = (label: string, value: ReactNode) => (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          {getUiLabel("MEDICINE_TAB_TITLE")}
        </h2>
        {medicinesTabActions ??
          (s?.canPrescribe ? (
            <Link
              aria-label={
                patientName
                  ? getUiLabel("ENDO_PATIENT_PRESCRIBE_ARIA", {
                      patient: patientName,
                    })
                  : undefined
              }
              className="inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
              href={`/prescribe?patient=${encodeURIComponent(patientId)}`}
            >
              {getUiLabel("ADMIN_MEDICINES_PRESCRIBE_BUTTON")}
            </Link>
          ) : null)}
      </div>
      <Card className="grid gap-3 p-4">
        <h3 className="text-base font-semibold">
          {getUiLabel("MEDICINE_SUMMARY_TITLE")}
        </h3>
        {summary.error ? (
          errorBlock(summary.error, summary.retry)
        ) : s ? (
          noMedicines ? (
            <p className="text-sm text-muted-foreground">
              {getUiLabel("MEDICINE_EMPTY")}
            </p>
          ) : (
            <dl className="grid gap-2 text-sm">
              {row(
                getUiLabel("MEDICINE_SUMMARY_ONGOING_LABEL"),
                s.ongoing.length
                  ? getUiLabel("MEDICINE_SUMMARY_ONGOING_VALUE_LABEL", {
                      count: s.ongoing.length,
                      names: s.ongoing.join(", "),
                    })
                  : none,
              )}
              {row(
                getUiLabel("MEDICINE_SUMMARY_NEXT_DOSE_LABEL"),
                s.nextDose ? (
                  <span className="grid gap-0.5 text-right">
                    <span>{s.nextDose}</span>
                    {s.nextDoseGroups.map((g) => (
                      <span
                        className="text-xs font-normal text-muted-foreground"
                        key={g.heading}
                      >
                        {g.heading}:{" "}
                        {g.doses
                          .map((d) =>
                            [d.name, d.strength].filter(Boolean).join(" "),
                          )
                          .join(", ")}
                      </span>
                    ))}
                  </span>
                ) : (
                  dash
                ),
              )}
              {row(
                getUiLabel("MEDICINE_SUMMARY_LAST_RX_LABEL"),
                s.lastPrescription ? (
                  <span className="flex flex-wrap items-center gap-2">
                    {getUiLabel("MEDICINE_SUMMARY_LAST_RX_VALUE_LABEL", {
                      rxId: s.lastPrescription.rxNumber ?? "",
                      date: dayYear(s.lastPrescription.issuedOn),
                      prescriber: s.lastPrescription.prescriber ?? "",
                    })}
                    {s.lastPrescription.fileName &&
                    s.lastPrescription.rxNumber ? (
                      <button
                        aria-label={getUiLabel("PATIENT_RX_PDF_CHIP_ARIA", {
                          rxId: s.lastPrescription.rxNumber,
                        })}
                        className="min-h-7 rounded-full border bg-card px-3 text-xs hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        onClick={() => setPdf(true)}
                        type="button"
                      >
                        {getUiLabel("PATIENT_RX_PDF_CHIP", {
                          rxId: s.lastPrescription.rxNumber,
                        })}
                      </button>
                    ) : null}
                  </span>
                ) : (
                  dash
                ),
              )}
              {row(
                getUiLabel("MEDICINE_SUMMARY_ENDING_SOON_LABEL"),
                s.endingSoon.length ? (
                  <ul className="grid gap-0.5" role="list">
                    {s.endingSoon.map((m) => (
                      <li key={m.name}>
                        {getUiLabel(
                          "MEDICINE_SUMMARY_ENDING_SOON_VALUE_LABEL",
                          {
                            medicine: m.name,
                            date: day(m.end),
                          },
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  none
                ),
              )}
            </dl>
          )
        ) : (
          <SkeletonBlock lines={4} />
        )}
        {pdf && s?.lastPrescription?.fileName ? (
          <PdfViewer
            fileName={s.lastPrescription.fileName}
            onOpenChange={(next) => !next && setPdf(false)}
            open
            src={`/api/prescriptions/${encodeURIComponent(s.lastPrescription.id)}/pdf`}
          />
        ) : null}
      </Card>

      {noMedicines ? null : (
        <Card className="grid gap-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold">
              {getUiLabel("MEDICINE_SCHEDULE_TITLE")}
            </h3>
            <div className="flex items-center gap-2">
              <button
                aria-label={getUiLabel("MEDICINE_SCHEDULE_PREVIOUS_ARIA")}
                className="size-8 rounded-md border hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                onClick={() => goTo(addDays(date, -1))}
                type="button"
              >
                ‹
              </button>
              <Input
                aria-label={getUiLabel("MEDICINE_SCHEDULE_DATE_ARIA")}
                className="w-40"
                onChange={(event) =>
                  DATE_PARAM.test(event.target.value) &&
                  goTo(event.target.value)
                }
                type="date"
                value={date}
              />
              <button
                aria-label={getUiLabel("MEDICINE_SCHEDULE_NEXT_ARIA")}
                className="size-8 rounded-md border hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                onClick={() => goTo(addDays(date, 1))}
                type="button"
              >
                ›
              </button>
              <LabelButton
                disabled={date === now}
                labelKey="MEDICINE_SCHEDULE_TODAY_BUTTON"
                onClick={() => goTo(now)}
                variant="outline"
              />
            </div>
          </div>
          {schedule.error ? (
            errorBlock(schedule.error, schedule.retry)
          ) : schedule.data ? (
            schedule.data.groups.length === 0 ? (
              <p className="text-sm text-muted-foreground" role="status">
                {getUiLabel("MEDICINE_SCHEDULE_EMPTY")}
              </p>
            ) : (
              <div aria-live="polite" className="grid gap-3">
                {schedule.data.groups.map((group) => (
                  <section className="grid gap-1" key={group.heading}>
                    <h4 className="text-sm font-semibold">
                      {group.heading}{" "}
                      <span className="font-normal text-muted-foreground">
                        ({group.window})
                      </span>
                    </h4>
                    <ul className="grid gap-1 text-sm" role="list">
                      {group.doses.map((dose, index) => (
                        <li className="grid" key={`${dose.name}-${index}`}>
                          <span>
                            {[dose.name, dose.strength, dose.frequency]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                          {dose.form ? (
                            <span className="text-xs text-muted-foreground">
                              {dose.form}
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )
          ) : (
            <SkeletonBlock lines={3} />
          )}
        </Card>
      )}
      {noMedicines ? null : <DoseHistory patientId={patientId} />}
    </div>
  );
}
