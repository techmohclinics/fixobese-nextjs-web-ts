"use client";

import useUiLabels from "@/hooks/use-ui-label";
import { formatFlagDay } from "@/lib/wellbeing/flags";
import type { WellbeingEntry } from "@/lib/patient";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

/** Wellbeing (last 3) (SHR-006): the latest check-ins, with a Flag badge on red-flag ones. Plain text only. */
export default function WellbeingCard({
  entries,
}: {
  entries: WellbeingEntry[];
}) {
  const { getUiLabel } = useUiLabels();
  return (
    <Card className="grid gap-3 p-4">
      <h2 className="text-base font-semibold">
        {getUiLabel("PATIENT_WELLBEING_TITLE")}
      </h2>
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {getUiLabel("PATIENT_WELLBEING_EMPTY")}
        </p>
      ) : (
        <ul className="grid gap-2 text-sm">
          {entries.slice(0, 3).map((e) => (
            <li
              className="flex flex-wrap items-center gap-2 break-words"
              key={e.date}
            >
              <span>
                {getUiLabel("PATIENT_WELLBEING_ENTRY_LABEL", {
                  date: formatFlagDay(e.date),
                  text:
                    e.text === "—" || !e.text.trim()
                      ? getUiLabel("PATIENT_WELLBEING_NO_SIDE_EFFECTS_LABEL")
                      : e.text,
                })}
              </span>
              {e.flag ? (
                <Badge variant="destructive">
                  {getUiLabel("PATIENT_WELLBEING_FLAG_BADGE")}
                </Badge>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
