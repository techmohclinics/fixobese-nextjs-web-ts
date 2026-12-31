"use client";

import { useEffect, useState, type ReactNode } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import type { DoseHistory as Data, HistoryStatus } from "@/lib/patient";
import { cn } from "@/lib/utils";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import PdfViewer from "@/components/ui/pdf-viewer";
import { SkeletonBlock } from "@/components/ui/skeleton-variants";

const CHIPS = [
  { id: undefined, key: "MEDICINE_HISTORY_FILTER_ALL_CHIP" },
  { id: "Ongoing", key: "MEDICINE_HISTORY_FILTER_ONGOING_CHIP" },
  { id: "Finished", key: "MEDICINE_HISTORY_FILTER_FINISHED_CHIP" },
  { id: "Stopped", key: "MEDICINE_HISTORY_FILTER_STOPPED_CHIP" },
] as const;
const EMPTY_KEY = {
  Ongoing: "MEDICINE_HISTORY_EMPTY_ONGOING",
  Finished: "MEDICINE_HISTORY_EMPTY_FINISHED",
  Stopped: "MEDICINE_HISTORY_EMPTY_STOPPED",
} as const;
const STATUS = {
  ONGOING: { key: "MEDICINE_STATUS_ONGOING_BADGE", variant: "info" },
  FINISHED: { key: "MEDICINE_STATUS_FINISHED_BADGE", variant: "neutral" },
  STOPPED: { key: "MEDICINE_STATUS_STOPPED_BADGE", variant: "destructive" },
} as const;

/**
 * Dose history (SHR-009b), read only: one card per medicine with its steps oldest
 * first. Exported so the Endocrinologist's Prescribe screen can mount the same
 * component. Filtering is done by the ERP.
 */
export default function DoseHistory({ patientId }: { patientId: string }) {
  const { getUiLabel } = useUiLabels();
  const [status, setStatus] = useState<HistoryStatus | undefined>();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    key: string;
    data?: Data;
    error?: unknown;
  } | null>(null);
  const [pdf, setPdf] = useState<{ id: string; fileName: string } | null>(null);
  const key = `${patientId}|${status ?? ""}|${attempt}`;

  useEffect(() => {
    let live = true;
    apiRequest<Data>(
      `/api/patients/${encodeURIComponent(patientId)}/medicines/history`,
      { params: { status } },
    )
      .then((r) => live && setState({ key, data: r.data }))
      .catch((error) => live && setState({ key, error }));
    return () => {
      live = false;
    };
  }, [patientId, status, key]);

  const current = state?.key === key ? state : null;
  const data = current?.data;

  let body: ReactNode = <SkeletonBlock lines={5} />;
  if (current?.error) {
    body = (
      <div className="grid justify-items-start gap-2" role="alert">
        <p className="text-sm text-destructive">
          {getUiLabel(errorToLabelKey(current.error))}
        </p>
        <LabelButton
          labelKey="COMMON_BUTTON_TRY_AGAIN"
          onClick={() => setAttempt((n) => n + 1)}
          variant="outline"
        />
      </div>
    );
  } else if (data) {
    if (data.none) {
      body = (
        <p className="text-sm text-muted-foreground">
          {getUiLabel("MEDICINE_EMPTY")}
        </p>
      );
    } else if (data.courses.length === 0) {
      body = (
        <div className="grid gap-1 text-sm text-muted-foreground">
          <p>{status ? getUiLabel(EMPTY_KEY[status]) : null}</p>
          <p>{getUiLabel("MEDICINE_HISTORY_EMPTY_HINT")}</p>
        </div>
      );
    } else {
      body = (
        <div className="grid gap-3">
          {data.courses.map((course) => (
            <article
              aria-labelledby={`dose-${course.name}`}
              className="grid gap-2 rounded-lg border p-3"
              key={course.name}
            >
              <div className="flex flex-wrap items-center gap-2">
                <h4
                  className="text-sm font-semibold"
                  id={`dose-${course.name}`}
                >
                  {course.form
                    ? getUiLabel("MEDICINE_HISTORY_MEDICINE_LABEL", {
                        medicine: course.name,
                        form: course.form,
                      })
                    : course.name}
                </h4>
                {course.status ? (
                  <Badge variant={STATUS[course.status].variant}>
                    {getUiLabel(STATUS[course.status].key)}
                  </Badge>
                ) : null}
              </div>
              {course.stopDetail ? (
                <p className="text-sm">{course.stopDetail}</p>
              ) : null}
              <ol className="grid gap-2" role="list">
                {course.steps.map((step) => (
                  <li
                    className={cn(
                      "grid gap-0.5 rounded-md p-2 text-sm",
                      step.current && "bg-accent",
                    )}
                    key={step.key}
                  >
                    {step.current ? (
                      <span className="sr-only">
                        {getUiLabel("MEDICINE_HISTORY_CURRENT_ARIA")}
                      </span>
                    ) : null}
                    <span className="font-medium">
                      {step.dates} · {step.length}
                      {step.starts ? ` · ${step.starts}` : ""}
                    </span>
                    <span>
                      {step.dose} · {step.changeLabel}
                    </span>
                    {step.when ? (
                      <span className="text-muted-foreground">{step.when}</span>
                    ) : null}
                    <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {step.prescriber
                        ? getUiLabel("MEDICINE_HISTORY_PRESCRIBER_LABEL", {
                            prescriber: step.prescriber,
                          })
                        : null}
                      {step.rxNumber && step.fileName ? (
                        <button
                          aria-label={getUiLabel("PATIENT_RX_PDF_CHIP_ARIA", {
                            rxId: step.rxNumber,
                          })}
                          className="min-h-7 rounded-full border bg-card px-3 text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          onClick={() =>
                            setPdf({
                              id: step.prescriptionId,
                              fileName: step.fileName as string,
                            })
                          }
                          type="button"
                        >
                          {getUiLabel("PATIENT_RX_PDF_CHIP", {
                            rxId: step.rxNumber,
                          })}
                        </button>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      );
    }
  }

  return (
    <Card className="grid gap-3 p-4">
      <h3 className="text-base font-semibold">
        {getUiLabel("MEDICINE_HISTORY_TITLE")}
      </h3>
      <div
        aria-label={getUiLabel("MEDICINE_HISTORY_FILTERS_ARIA")}
        className="flex flex-wrap gap-2"
        role="radiogroup"
      >
        {CHIPS.map((chip) => (
          <button
            aria-checked={status === chip.id}
            className={cn(
              "min-h-8 rounded-full border px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              status === chip.id
                ? "border-transparent bg-primary text-primary-foreground"
                : "bg-card hover:bg-muted",
            )}
            key={chip.key}
            onClick={() => setStatus(chip.id)}
            role="radio"
            type="button"
          >
            {getUiLabel(chip.key)}
          </button>
        ))}
      </div>
      {body}
      {pdf ? (
        <PdfViewer
          fileName={pdf.fileName}
          onOpenChange={(next) => !next && setPdf(null)}
          open
          src={`/api/prescriptions/${encodeURIComponent(pdf.id)}/pdf`}
        />
      ) : null}
    </Card>
  );
}
