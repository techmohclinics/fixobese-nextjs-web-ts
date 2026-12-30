import { useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { useToast } from "@/providers/toast-provider";
import {
  BAND_LABEL_KEY,
  BAND_TONE,
  deriveOnboardingStatus,
  formatClinicDate,
  onboardingBadgeText,
  bandFor,
  type AssessmentCard as AssessmentData,
} from "@/lib/patient";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { LineChartWithTarget } from "@/components/ui/chart-wrappers";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";

const DOMAIN_KEY = {
  1: "PATIENT_OASIS_DOMAIN_BODY_WEIGHT_LABEL",
  2: "PATIENT_OASIS_DOMAIN_COMORBIDITIES_LABEL",
  3: "PATIENT_OASIS_DOMAIN_LIFESTYLE_LABEL",
  4: "PATIENT_OASIS_DOMAIN_MENTAL_HEALTH_LABEL",
  5: "PATIENT_OASIS_DOMAIN_QUALITY_OF_LIFE_LABEL",
  6: "PATIENT_OASIS_DOMAIN_BODY_COMPOSITION_LABEL",
  7: "PATIENT_OASIS_DOMAIN_METABOLIC_LABS_LABEL",
} as const;

const BAND_VARIANT = {
  success: "success",
  info: "info",
  warning: "warning",
  danger: "destructive",
} as const;

/** Green up to 25 %, orange up to 50 %, red above (SHR-004 AC-7), on the unrounded ratio. */
export const domainTone = (points: number, max: number) => {
  const ratio = points / max;
  return ratio <= 0.25 ? "green" : ratio <= 0.5 ? "orange" : "red";
};
const BAR_COLOUR = {
  green: "bg-success",
  orange: "bg-warning",
  red: "bg-destructive",
} as const;

/**
 * OASIS card (SHR-004), read only. Shows what `portal.patient.overview` gives:
 * status, score and band, onboarded date and the seven domain bars.
 * the score history, chart and next re-take date come from the same call.
 */
export default function AssessmentCard({
  data,
  onOpenRecord,
  patientId,
  canRequestRetake = false,
}: {
  data: AssessmentData;
  /** Given to users with `assessment.edit` (ADM-018): the admin title, note and the Open button. */
  onOpenRecord?: () => void;
  /** With `canRequestRetake`: the patient the "Trigger re-take" button is for. */
  patientId?: string;
  /** `assessment.request_retake`: shows "Trigger re-take" once the assessment is submitted. */
  canRequestRetake?: boolean;
}) {
  const { getUiLabel } = useUiLabels();
  const { toast } = useToast();
  const [asked, setAsked] = useState<{ at: string; by: string } | null>(null);
  const [retakeBusy, setRetakeBusy] = useState(false);
  const [retakeError, setRetakeError] = useState<string | null>(null);
  const requestRetake = async () => {
    if (retakeBusy || !patientId) return;
    setRetakeBusy(true);
    setRetakeError(null);
    try {
      const { data: answer } = await apiRequest<{
        requestedAt: string;
        requestedBy: string;
      }>(`/api/patients/${encodeURIComponent(patientId)}/assessment/retake`, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
      });
      setAsked({ at: answer.requestedAt, by: answer.requestedBy });
      toast({
        message: getUiLabel("ADMIN_OASIS_RETAKE_TOAST"),
        tone: "success",
      });
    } catch (failure) {
      setRetakeError(
        getUiLabel(
          (failure as { code?: string }).code === "not_submitted"
            ? "ADMIN_OASIS_RETAKE_NOT_SUBMITTED"
            : errorToLabelKey(failure),
        ),
      );
    } finally {
      setRetakeBusy(false);
    }
  };
  const requestedAt = asked?.at ?? data.retakeRequestedAt;
  const status = {
    ...deriveOnboardingStatus(
      data.status === "AWAITING_PATIENT" || data.status === "SKIPPED_BY_PATIENT"
        ? Array.from({ length: data.done }, (_, i) => i + 1)
        : [1, 2, 3, 4, 5, ...(data.status === "COMPLETE" ? [6, 7] : [])],
    ),
  };
  const lastRetake = data.history.length > 1 ? data.history.at(-1) : undefined;
  const rows = [...data.history]
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((entry, index, all) => {
      const previous = all[index + 1];
      const percent = Math.round((entry.points / entry.max) * 100);
      return {
        ...entry,
        percent,
        band: bandFor(percent),
        delta: previous ? entry.points - previous.points : null,
      };
    });
  return (
    <Card className="grid gap-4 p-4 md:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">
          {getUiLabel(
            onOpenRecord ? "ADMIN_OASIS_CARD_TITLE" : "PATIENT_OASIS_TITLE",
          )}
        </h2>
        <Badge
          variant={
            status.tone === "success"
              ? "success"
              : status.tone === "warning"
                ? "warning"
                : "neutral"
          }
        >
          {onboardingBadgeText(status, getUiLabel)}
        </Badge>
      </div>
      <p className="text-sm text-muted-foreground">
        {getUiLabel(
          onOpenRecord ? "ADMIN_OASIS_CARD_NOTE" : "PATIENT_OASIS_NOTE",
        )}
      </p>
      {onOpenRecord ? (
        <div>
          <LabelButton
            labelKey="ADMIN_OASIS_OPEN_EDIT_BUTTON"
            onClick={onOpenRecord}
            variant="outline"
          />
        </div>
      ) : null}
      {data.submittedAt && (canRequestRetake || requestedAt) ? (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {requestedAt ? (
            <p>
              {asked
                ? getUiLabel("ADMIN_OASIS_RETAKE_REQUESTED_BY", {
                    name: asked.by,
                    date: formatClinicDate(requestedAt),
                  })
                : getUiLabel("ADMIN_OASIS_RETAKE_REQUESTED", {
                    date: formatClinicDate(requestedAt),
                  })}
            </p>
          ) : null}
          {canRequestRetake && patientId && !requestedAt ? (
            <LabelButton
              disabled={retakeBusy}
              labelKey="ADMIN_OASIS_RETAKE_BUTTON"
              onClick={() => void requestRetake()}
              variant="outline"
            />
          ) : null}
          {retakeError ? (
            <p className="text-destructive" role="alert">
              {retakeError}
            </p>
          ) : null}
        </div>
      ) : null}
      {data.submittedAt === null && !data.score ? (
        <p className="text-sm">{getUiLabel("PATIENT_OASIS_EMPTY")}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-4">
            <div className="grid">
              <span className="text-4xl font-semibold">
                {data.score
                  ? data.score.percent
                  : getUiLabel("PATIENT_VALUE_NONE_LABEL")}
              </span>
              <span className="text-xs text-muted-foreground">
                {getUiLabel("PATIENT_OASIS_SCORE_LABEL")}
              </span>
            </div>
            {data.score ? (
              <Badge variant={BAND_VARIANT[BAND_TONE[data.score.band]]}>
                {getUiLabel(BAND_LABEL_KEY[data.score.band])}
              </Badge>
            ) : null}
            {data.submittedAt ? (
              <div className="grid text-sm text-muted-foreground">
                <p>
                  {lastRetake
                    ? getUiLabel("PATIENT_OASIS_DATES_LABEL", {
                        onboarded: formatClinicDate(data.submittedAt),
                        retake: formatClinicDate(lastRetake.at),
                      })
                    : getUiLabel("PATIENT_OASIS_ONBOARDED_ONLY_LABEL", {
                        onboarded: formatClinicDate(data.submittedAt),
                      })}
                </p>
                {data.nextRetakeAt ? (
                  <p>
                    {getUiLabel("PATIENT_OASIS_NEXT_RETAKE_LABEL", {
                      date: formatClinicDate(data.nextRetakeAt),
                    })}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
          {data.domains.length ? (
            <section aria-labelledby="oasis-domains" className="grid gap-3">
              <h3 className="text-sm font-semibold" id="oasis-domains">
                {getUiLabel("PATIENT_OASIS_DOMAINS_TITLE")}
              </h3>
              <ul className="grid gap-3" role="list">
                {data.domains.map((d) => {
                  const name = getUiLabel(
                    DOMAIN_KEY[d.number as keyof typeof DOMAIN_KEY],
                  );
                  const entered = d.points !== null && d.max;
                  return (
                    <li className="grid gap-1" key={d.number}>
                      <div className="flex justify-between gap-3 text-sm">
                        <span>{name}</span>
                        <span className="text-muted-foreground">
                          {entered
                            ? getUiLabel("PATIENT_OASIS_DOMAIN_VALUE_LABEL", {
                                score: d.points as number,
                                max: d.max as number,
                                percent: Math.round(
                                  ((d.points as number) / (d.max as number)) *
                                    100,
                                ),
                              })
                            : getUiLabel(
                                "PATIENT_OASIS_DOMAIN_NOT_ENTERED_LABEL",
                              )}
                        </span>
                      </div>
                      {entered ? (
                        <div
                          aria-label={getUiLabel("PATIENT_OASIS_BAR_ARIA", {
                            domain: name,
                            score: d.points as number,
                            max: d.max as number,
                          })}
                          aria-valuemax={d.max as number}
                          aria-valuemin={0}
                          aria-valuenow={d.points as number}
                          className="h-2 rounded-full bg-muted"
                          role="meter"
                        >
                          <div
                            className={`h-2 rounded-full ${BAR_COLOUR[domainTone(d.points as number, d.max as number)]}`}
                            style={{
                              width: `${((d.points as number) / (d.max as number)) * 100}%`,
                            }}
                          />
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
          {rows.length ? (
            <section aria-labelledby="oasis-history" className="grid gap-3">
              <h3 className="text-sm font-semibold" id="oasis-history">
                {getUiLabel("PATIENT_OASIS_HISTORY_TITLE")}
              </h3>
              {rows.length > 1 ? (
                <LineChartWithTarget
                  data={[...rows].reverse().map((r) => ({
                    label: formatClinicDate(r.at),
                    value: r.percent,
                  }))}
                  titleKey="PATIENT_OASIS_CHART_ARIA"
                  unit="%"
                />
              ) : null}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-muted-foreground">
                      <th className="py-1 pr-3 font-medium">
                        {getUiLabel("PATIENT_OASIS_HISTORY_COLUMN_DATE")}
                      </th>
                      <th className="py-1 pr-3 font-medium">
                        {getUiLabel("PATIENT_OASIS_HISTORY_COLUMN_POINTS")}
                      </th>
                      <th className="py-1 pr-3 font-medium">
                        {getUiLabel("PATIENT_OASIS_HISTORY_COLUMN_PERCENT")}
                      </th>
                      <th className="py-1 pr-3 font-medium">
                        {getUiLabel("PATIENT_OASIS_HISTORY_COLUMN_BAND")}
                      </th>
                      <th className="py-1 font-medium">
                        {getUiLabel("PATIENT_OASIS_HISTORY_COLUMN_CHANGE")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.at}>
                        <td className="py-1 pr-3">{formatClinicDate(r.at)}</td>
                        <td className="py-1 pr-3">
                          {getUiLabel("PATIENT_OASIS_POINTS_LABEL", {
                            points: r.points,
                            max: r.max,
                          })}
                        </td>
                        <td className="py-1 pr-3">{r.percent}%</td>
                        <td className="py-1 pr-3">
                          {getUiLabel(BAND_LABEL_KEY[r.band])}
                        </td>
                        <td className="py-1">
                          {r.delta === null
                            ? getUiLabel("PATIENT_VALUE_NONE_LABEL")
                            : r.delta === 0
                              ? getUiLabel("PATIENT_OASIS_CHANGE_SAME_LABEL")
                              : Math.abs(r.delta) === 1
                                ? getUiLabel(
                                    r.delta < 0
                                      ? "PATIENT_OASIS_CHANGE_DOWN_ONE_LABEL"
                                      : "PATIENT_OASIS_CHANGE_UP_ONE_LABEL",
                                  )
                                : getUiLabel(
                                    r.delta < 0
                                      ? "PATIENT_OASIS_CHANGE_DOWN_LABEL"
                                      : "PATIENT_OASIS_CHANGE_UP_LABEL",
                                    { n: Math.abs(r.delta) },
                                  )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}
        </>
      )}
    </Card>
  );
}
