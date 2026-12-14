import useUiLabels from "@/hooks/use-ui-label";
import {
  BAND_LABEL_KEY,
  BAND_TONE,
  deriveOnboardingStatus,
  formatClinicDate,
  onboardingBadgeText,
  type AssessmentCard as AssessmentData,
} from "@/lib/patient";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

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
 * status, score and band, onboarded date and the seven domain bars. Score history,
 * the next re-take date and the chart wait for an ERP endpoint.
 */
export default function AssessmentCard({ data }: { data: AssessmentData }) {
  const { getUiLabel } = useUiLabels();
  const status = {
    ...deriveOnboardingStatus(
      data.status === "AWAITING_PATIENT"
        ? Array.from({ length: data.done }, (_, i) => i + 1)
        : [1, 2, 3, 4, 5, ...(data.status === "COMPLETE" ? [6, 7] : [])],
    ),
  };
  return (
    <Card className="grid gap-4 p-4 md:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">
          {getUiLabel("PATIENT_OASIS_TITLE")}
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
        {getUiLabel("PATIENT_OASIS_NOTE")}
      </p>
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
              <p className="text-sm text-muted-foreground">
                {getUiLabel("PATIENT_OASIS_ONBOARDED_ONLY_LABEL", {
                  onboarded: formatClinicDate(data.submittedAt),
                })}
              </p>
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
        </>
      )}
    </Card>
  );
}
