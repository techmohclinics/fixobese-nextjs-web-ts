"use client";

import useUiLabels from "@/hooks/use-ui-label";
import { formatFlagDay } from "@/lib/wellbeing/flags";
import type { RecentLog, SevenDays } from "@/lib/diet-tracking/macro";
import { Card } from "@/components/ui/card";
import { BarChartWithTarget } from "@/components/ui/chart-wrappers";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** `2026-12-02` -> `Wed 02` (a clinic day, so no time zone maths). */
function dayLabel(day: string) {
  const weekday = WEEKDAYS[new Date(`${day}T00:00:00Z`).getUTCDay()];
  return `${weekday} ${day.slice(8, 10)}`;
}

/** The two cards under the target form (DIE-017): seven days of calories against target, and the latest entries. */
export function SevenDaysCard({ data }: { data: SevenDays }) {
  const { getUiLabel } = useUiLabels();
  return (
    <Card className="grid gap-2 p-4">
      <h2 className="text-lg font-semibold">
        {getUiLabel("DIET_MACRO_SEVEN_TITLE")}
      </h2>
      {data.message ? (
        <p className="text-sm text-muted-foreground">
          {getUiLabel("DIET_MACRO_RECENT_NONE")}
        </p>
      ) : (
        <>
          <BarChartWithTarget
            data={data.days.map((d) => ({
              label: dayLabel(d.date),
              value: d.logged ? d.calories : null,
              ...(d.target === null ? {} : { target: d.target }),
            }))}
            titleKey="DIET_MACRO_SEVEN_TITLE"
            unit={getUiLabel("DIET_UNIT_KCAL")}
          />
          <p className="text-xs text-muted-foreground">
            {data.target === null
              ? null
              : `${getUiLabel("DIET_MACRO_SEVEN_TARGET", { value: data.target })} · `}
            {getUiLabel("DIET_MACRO_SEVEN_OVER_LEGEND")}
          </p>
        </>
      )}
    </Card>
  );
}

export function RecentLogCard({ data }: { data: RecentLog }) {
  const { getUiLabel } = useUiLabels();
  return (
    <Card className="grid gap-2 p-4">
      <h2 className="text-lg font-semibold">
        {getUiLabel("DIET_MACRO_RECENT_TITLE")}
      </h2>
      {data.empty ? (
        <p className="text-sm text-muted-foreground">
          {getUiLabel("DIET_MACRO_RECENT_NONE")}
        </p>
      ) : (
        <ul className="grid gap-1 text-sm">
          {data.entries.map((e) => (
            <li key={e.id}>
              <span className="text-muted-foreground">
                {formatFlagDay(e.date)} · {e.mealName} ·{" "}
              </span>
              {getUiLabel("DIET_MACRO_RECENT_ENTRY", {
                food: e.foodName,
                portion: `${e.quantity} ${e.measure}`,
                calories: e.calories,
                protein: e.protein,
              })}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
