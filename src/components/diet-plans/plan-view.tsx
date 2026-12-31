"use client";

import { useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import {
  dayWarning,
  type DietValues,
  type Plan,
  type PlanDay,
} from "@/lib/diet-plans/types";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import SegmentedControl from "@/components/ui/segmented-control";

const DAY_LABEL = {
  all: "ADMIN_DIETPLAN_DAY_ALL",
  mon: "ADMIN_DIETPLAN_DAY_MON",
  tue: "ADMIN_DIETPLAN_DAY_TUE",
  wed: "ADMIN_DIETPLAN_DAY_WED",
  thu: "ADMIN_DIETPLAN_DAY_THU",
  fri: "ADMIN_DIETPLAN_DAY_FRI",
  sat: "ADMIN_DIETPLAN_DAY_SAT",
  sun: "ADMIN_DIETPLAN_DAY_SUN",
} as const;

function Day({ day, targets }: { day: PlanDay; targets: DietValues | null }) {
  const { getUiLabel } = useUiLabels();
  const warning = dayWarning(day.totals.calories, targets?.calories);
  return (
    <div className="grid gap-3">
      {day.meals.map((meal) => (
        <Card className="grid gap-2 p-4" key={meal.key}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-semibold">
              {meal.name}
              {meal.time ? (
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  {getUiLabel("DIET_PLAN_MEAL_TIME", { time: meal.time })}
                </span>
              ) : null}
            </h3>
            <span className="text-sm text-muted-foreground">
              {meal.target === null
                ? getUiLabel("DIET_PLAN_MEAL_SUMMARY_NO_TARGET", {
                    planned: meal.planned,
                  })
                : getUiLabel("DIET_PLAN_MEAL_SUMMARY", {
                    planned: meal.planned,
                    target: meal.target,
                  })}
            </span>
          </div>
          {meal.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {getUiLabel("DIET_PLAN_MEAL_EMPTY")}
            </p>
          ) : (
            <ul className="grid gap-1 text-sm">
              {meal.items.map((item) => (
                <li key={item.row}>
                  <div>
                    {getUiLabel("DIET_PLAN_ITEM", {
                      food: item.name,
                      quantity: item.quantity,
                      measure: item.measure,
                    })}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {getUiLabel("DIET_PLAN_ITEM_MACROS", {
                      calories: item.calories,
                      protein: item.protein,
                      carbs: item.carbs,
                      fat: item.fat,
                    })}
                    {item.note ? ` · ${item.note}` : ""}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ))}
      <p className="text-sm font-medium">
        {getUiLabel("DIET_PLAN_DAY_TOTALS", {
          calories: day.totals.calories,
          protein: day.totals.protein,
          carbs: day.totals.carbs,
          fat: day.totals.fat,
          fibre: day.totals.fibre,
        })}
      </p>
      {warning ? (
        <p className="text-sm text-warning" role="status">
          {getUiLabel(
            warning.way === "OVER"
              ? "DIET_PLAN_WARNING_OVER"
              : "DIET_PLAN_WARNING_UNDER",
            { kcal: warning.kcal.toLocaleString("en-US") },
          )}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The plan's body (DIE-020, read only for now): one section per meal slot with its time,
 * planned against target calories and its foods, for the one every-day plan or for each
 * weekday. Totals and over/under warnings use today's targets, as the ERP does.
 */
export default function PlanView({
  plan,
  targets,
}: {
  plan: Plan;
  targets: DietValues | null;
}) {
  const { getUiLabel } = useUiLabels();
  const [selected, setSelected] = useState(plan.days[0]?.day ?? "all");
  const day = plan.days.find((d) => d.day === selected) ?? plan.days[0];
  if (!day) return null;
  return (
    <div className="grid gap-3">
      {plan.sameEveryDay ? (
        <Badge variant="neutral">{getUiLabel("ADMIN_DIETPLAN_DAY_ALL")}</Badge>
      ) : (
        <SegmentedControl
          ariaLabel={getUiLabel("DIET_PLAN_DAY_ARIA")}
          onChange={setSelected}
          options={plan.days.map((d) => ({
            value: d.day,
            label: getUiLabel(DAY_LABEL[d.day as keyof typeof DAY_LABEL]),
          }))}
          value={day.day}
        />
      )}
      <Day day={day} targets={targets} />
    </div>
  );
}
