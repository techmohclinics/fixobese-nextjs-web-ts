"use client";

import { Frown, Meh, Smile } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { formatFlagDay } from "@/lib/wellbeing/flags";
import type { WellbeingLog } from "@/lib/patient/wellbeing-history";
import type { PlainUiLabelKey } from "@/types";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import { SkeletonCard } from "@/components/ui/skeleton-variants";

const MOOD: Record<
  NonNullable<WellbeingLog["mood"]>,
  { key: PlainUiLabelKey; Icon: typeof Smile }
> = {
  "Very good": { key: "ADMIN_WELLBEING_MOOD_VERY_GOOD", Icon: Smile },
  Good: { key: "ADMIN_WELLBEING_MOOD_GOOD", Icon: Smile },
  Okay: { key: "ADMIN_WELLBEING_MOOD_OKAY", Icon: Meh },
  Bad: { key: "ADMIN_WELLBEING_MOOD_BAD", Icon: Frown },
  "Very bad": { key: "ADMIN_WELLBEING_MOOD_VERY_BAD", Icon: Frown },
};
const HUNGER: Record<NonNullable<WellbeingLog["hunger"]>, PlainUiLabelKey> = {
  Increased: "ADMIN_WELLBEING_HUNGER_INCREASED",
  Decreased: "ADMIN_WELLBEING_HUNGER_DECREASED",
};

/** Wellbeing history (ADM-033): the patient's last ten logs. Drawn only with `wellbeing.view`. */
export default function WellbeingHistoryCard({
  patientId,
}: {
  patientId: string;
}) {
  const { getUiLabel } = useUiLabels();
  const [logs, setLogs] = useState<WellbeingLog[] | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    setFailed(false);
    try {
      const { data } = await apiRequest<{ logs: WellbeingLog[] }>(
        `/api/patients/${encodeURIComponent(patientId)}/wellbeing`,
      );
      setLogs(data.logs);
    } catch {
      setFailed(true);
    }
  }, [patientId]);
  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);
  const dash = getUiLabel("PATIENT_VALUE_NONE_LABEL");

  if (failed)
    return (
      <Card className="grid gap-2 p-4">
        <p className="text-sm text-destructive" role="alert">
          {getUiLabel("ADMIN_WELLBEING_LOAD_ERROR")}
        </p>
        <div>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load()}
            variant="outline"
          />
        </div>
      </Card>
    );
  if (!logs) return <SkeletonCard lines={4} />;

  return (
    <Card className="grid gap-3 p-4">
      <h2 className="text-base font-semibold">
        {getUiLabel("ADMIN_WELLBEING_TITLE")}
      </h2>
      {logs.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {getUiLabel("ADMIN_WELLBEING_EMPTY")}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="py-1 font-medium" scope="col">
                  {getUiLabel("ADMIN_WELLBEING_COLUMN_DATE")}
                </th>
                <th className="py-1 font-medium" scope="col">
                  {getUiLabel("ADMIN_WELLBEING_COLUMN_MOOD")}
                </th>
                <th className="py-1 font-medium" scope="col">
                  {getUiLabel("ADMIN_WELLBEING_COLUMN_HUNGER")}
                </th>
                <th className="py-1 font-medium" scope="col">
                  {getUiLabel("ADMIN_WELLBEING_COLUMN_SIDE_EFFECTS")}
                </th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => {
                const mood = l.mood ? MOOD[l.mood] : null;
                return (
                  <tr className="border-t" key={l.date}>
                    <td className="py-1.5">{formatFlagDay(l.date)}</td>
                    <td className="py-1.5">
                      {mood ? (
                        <span className="inline-flex items-center gap-1.5">
                          <mood.Icon aria-hidden="true" className="size-4" />
                          {getUiLabel(mood.key)}
                        </span>
                      ) : (
                        dash
                      )}
                    </td>
                    <td className="py-1.5">
                      {l.hunger ? getUiLabel(HUNGER[l.hunger]) : dash}
                    </td>
                    <td className="py-1.5 break-words">
                      {l.sideEffects || dash}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
