"use client";

import Link from "@/components/ui/app-link";
import useUiLabels from "@/hooks/use-ui-label";
import { formatFlagDay } from "@/lib/wellbeing/flags";
import {
  NUTRIENTS,
  type DayPoint,
  type Nutrient,
  type Review,
  type Verdict,
} from "@/lib/diet-tracking/types";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { LineChartWithTarget } from "@/components/ui/chart-wrappers";

const CHART_TITLE = {
  calories: "DIET_CHART_CALORIES",
  protein: "DIET_CHART_PROTEIN",
  carbs: "DIET_CHART_CARBS",
  fat: "DIET_CHART_FAT",
  fibre: "DIET_CHART_FIBRE",
} as const;

const VERDICT_LABEL = {
  ON_TARGET: "DIET_VERDICT_ON_TARGET",
  UNDER: "DIET_VERDICT_UNDER",
  NO_LOG: "DIET_VERDICT_NO_LOG",
  NO_TARGET: "DIET_VERDICT_NO_TARGET",
} as const;

const VERDICT_VARIANT: Record<
  Verdict,
  "success" | "destructive" | "warning" | "neutral"
> = {
  ON_TARGET: "success",
  OVER: "destructive",
  UNDER: "warning",
  NO_LOG: "neutral",
  NO_TARGET: "neutral",
};

function Tile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card className="grid gap-1 p-4">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
      {hint ? (
        <div className="text-xs text-muted-foreground">{hint}</div>
      ) : null}
    </Card>
  );
}

/**
 * The selected patient's review (DIE-005 to DIE-007): four tiles, a line chart per nutrient
 * against its target, and the daily log. Every number comes from the ERP; nothing is worked
 * out here except how it is laid out.
 */
export default function ReviewPanel({
  review,
  adjustPlan = true,
}: {
  review: Review;
  /** The "Adjust plan" link to the macro targets; off in Diet gaps (the Counsellor sets none). */
  adjustPlan?: boolean;
}) {
  const { getUiLabel } = useUiLabels();
  const none = getUiLabel("DIET_VALUE_NONE");
  const unitOf = (n: Nutrient) =>
    getUiLabel(n === "calories" ? "DIET_UNIT_KCAL" : "DIET_UNIT_GRAM");
  const show = (value: number | null, n: Nutrient) =>
    value === null ? none : `${value} ${unitOf(n)}`;
  const t = review.tiles;
  const verdictText = (p: DayPoint) =>
    p.verdict === "OVER"
      ? getUiLabel("DIET_VERDICT_OVER", { n: p.overBy ?? 0 })
      : getUiLabel(VERDICT_LABEL[p.verdict as keyof typeof VERDICT_LABEL]);

  return (
    <section
      aria-label={review.patientName}
      className="grid gap-4"
      data-testid="diet-review"
    >
      <header className="grid gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">{review.patientName}</h2>
          {adjustPlan ? (
            <Link
              className="inline-flex min-h-8 items-center rounded-full border border-primary px-3 text-sm text-primary hover:border-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              href={`/macro-targets?patient=${encodeURIComponent(review.patientId)}`}
            >
              {getUiLabel("DIET_ADJUST_PLAN")}
            </Link>
          ) : null}
        </div>
        <p className="text-sm text-muted-foreground">
          {review.setByName
            ? getUiLabel("DIET_REVIEW_SET_BY", { name: review.setByName })
            : getUiLabel("DIET_REVIEW_NO_TARGETS")}
        </p>
      </header>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile
          hint={
            t.targetCalories === null
              ? undefined
              : getUiLabel("DIET_TILE_TARGET", {
                  value: show(t.targetCalories, "calories"),
                })
          }
          label={getUiLabel("DIET_TILE_AVG_CALORIES")}
          value={show(t.avgCalories, "calories")}
        />
        <Tile
          hint={
            t.targetProtein === null
              ? undefined
              : getUiLabel("DIET_TILE_TARGET", {
                  value: show(t.targetProtein, "protein"),
                })
          }
          label={getUiLabel("DIET_TILE_AVG_PROTEIN")}
          value={show(t.avgProtein, "protein")}
        />
        <Tile
          label={getUiLabel("DIET_TILE_ON_TARGET")}
          value={getUiLabel("DIET_TILE_ON_TARGET_VALUE", {
            count: t.onTarget,
            logged: review.daysLogged,
          })}
        />
        <Tile label={getUiLabel("DIET_TILE_OVER")} value={String(t.over)} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {NUTRIENTS.map((n) => {
          const avg = review.averages[n];
          return (
            <Card className="grid gap-2 p-4" key={n}>
              <LineChartWithTarget
                data={review.series.map((p) => ({
                  label: formatFlagDay(p.date),
                  value: p.values[n],
                  ...(p.targets[n] === null ? {} : { target: p.targets[n] }),
                }))}
                titleKey={CHART_TITLE[n]}
                unit={unitOf(n)}
              />
              <p className="text-xs text-muted-foreground">
                {avg.average === null
                  ? none
                  : avg.target === null
                    ? getUiLabel("DIET_CHART_AVERAGE_NO_TARGET", {
                        value: show(avg.average, n),
                      })
                    : getUiLabel("DIET_CHART_AVERAGE", {
                        value: show(avg.average, n),
                        target: show(avg.target, n),
                      })}
              </p>
            </Card>
          );
        })}
      </div>
      <Card className="grid gap-3 p-4">
        <h3 className="text-lg font-semibold">
          {getUiLabel("DIET_DAILY_TITLE")}
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">
              {getUiLabel("DIET_DAILY_CAPTION")}
            </caption>
            <thead>
              <tr className="text-left text-muted-foreground">
                {(
                  [
                    "DIET_DAILY_DATE",
                    "DIET_DAILY_ENTRIES",
                    "DIET_DAILY_PHOTOS",
                    "DIET_CHART_CALORIES",
                    "DIET_CHART_PROTEIN",
                    "DIET_CHART_CARBS",
                    "DIET_CHART_FAT",
                    "DIET_CHART_FIBRE",
                    "DIET_DAILY_RESULT",
                  ] as const
                ).map((key) => (
                  <th className="py-1 pr-3 font-medium" key={key} scope="col">
                    {getUiLabel(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {review.daily.map((p) => (
                <tr className="border-t" key={p.date}>
                  <th className="py-2 pr-3 text-left font-normal" scope="row">
                    {formatFlagDay(p.date)}
                  </th>
                  <td className="py-2 pr-3">{p.entries}</td>
                  <td className="py-2 pr-3">{p.photos}</td>
                  {NUTRIENTS.map((n) => (
                    <td className="py-2 pr-3" key={n}>
                      {p.values[n] ?? none}
                    </td>
                  ))}
                  <td className="py-2">
                    <Badge variant={VERDICT_VARIANT[p.verdict]}>
                      {verdictText(p)}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
}
