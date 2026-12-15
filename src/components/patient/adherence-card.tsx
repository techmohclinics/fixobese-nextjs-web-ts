"use client";

import useUiLabels from "@/hooks/use-ui-label";
import type { DietAdherence } from "@/lib/patient";
import { Card } from "@/components/ui/card";
import Progress from "@/components/ui/progress";

/**
 * Adherence (30 days) (SHR-006): Diet and Activity bars, read only. There is deliberately no
 * Medication bar (OD-5). The ERP sends Diet only; Activity has no source yet, so it shows a dash.
 */
export default function AdherenceCard({ diet }: { diet: DietAdherence }) {
  const { getUiLabel } = useUiLabels();
  const bar = (
    metric: "PATIENT_ADHERENCE_DIET_LABEL" | "PATIENT_ADHERENCE_ACTIVITY_LABEL",
    percent: number | null,
    missingKey:
      "PATIENT_ADHERENCE_NO_PLAN_LABEL" | "PATIENT_ADHERENCE_UNAVAILABLE_LABEL",
  ) => {
    const name = getUiLabel(metric);
    const shown =
      percent === null ? null : Math.min(100, Math.max(0, Math.round(percent)));
    return (
      <div className="grid gap-1">
        <div className="flex items-center justify-between text-sm">
          <span>{name}</span>
          <span>
            {shown === null
              ? `${getUiLabel("PATIENT_VALUE_NONE_LABEL")} · ${getUiLabel(missingKey)}`
              : getUiLabel("PATIENT_ADHERENCE_VALUE_LABEL", { percent: shown })}
          </span>
        </div>
        <Progress
          label={
            shown === null
              ? name
              : getUiLabel("PATIENT_ADHERENCE_BAR_ARIA", {
                  metric: name,
                  percent: shown,
                })
          }
          value={shown ?? 0}
        />
      </div>
    );
  };
  return (
    <Card className="grid gap-3 p-4">
      <h2 className="text-base font-semibold">
        {getUiLabel("PATIENT_ADHERENCE_TITLE")}
      </h2>
      {bar(
        "PATIENT_ADHERENCE_DIET_LABEL",
        diet.percent,
        "PATIENT_ADHERENCE_NO_PLAN_LABEL",
      )}
      {bar(
        "PATIENT_ADHERENCE_ACTIVITY_LABEL",
        null,
        "PATIENT_ADHERENCE_UNAVAILABLE_LABEL",
      )}
    </Card>
  );
}
