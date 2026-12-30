"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import {
  addDays,
  localToday,
  weekOf,
  type ChipStatus,
  type FoodDay,
  type FoodWeek,
  type Macro,
} from "@/lib/patient/food-log";
import { formatFlagDay } from "@/lib/wellbeing/flags";
import type { PlainUiLabelKey } from "@/types";
import DietPlanPanel from "@/components/patient/diet-plan-panel";
import CustomFoodsCard from "@/components/patient/custom-foods-card";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import { SkeletonCard } from "@/components/ui/skeleton-variants";

type Answer = { day: FoodDay; loggedDays: string[] };

const MACROS: { id: Exclude<Macro, "calories">; label: PlainUiLabelKey }[] = [
  { id: "protein", label: "ADMIN_FOODLOG_PROTEIN_LABEL" },
  { id: "carbs", label: "ADMIN_FOODLOG_CARBS_LABEL" },
  { id: "fat", label: "ADMIN_FOODLOG_FAT_LABEL" },
  { id: "fibre", label: "ADMIN_FOODLOG_FIBRE_LABEL" },
];
const CHIP: Record<
  ChipStatus,
  {
    key: PlainUiLabelKey;
    variant: "info" | "success" | "warning" | "destructive";
  }
> = {
  "In progress": {
    key: "ADMIN_FOODLOG_STATUS_IN_PROGRESS_CHIP",
    variant: "info",
  },
  Met: { key: "ADMIN_FOODLOG_STATUS_MET_CHIP", variant: "success" },
  Under: { key: "ADMIN_FOODLOG_STATUS_UNDER_CHIP", variant: "warning" },
  Over: { key: "ADMIN_FOODLOG_STATUS_OVER_CHIP", variant: "destructive" },
};
const num = (n: number) => n.toLocaleString("en-US");
const weekday = (day: string) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));

/** Week summary (ADM-130): the ERP's numbers for the Monday-to-Sunday week of `date`. */
function WeekSummary({ date, patientId }: { date: string; patientId: string }) {
  const { getUiLabel: t } = useUiLabels();
  const [week, setWeek] = useState<FoodWeek | null>(null);
  const [failed, setFailed] = useState(false);
  const start = weekOf(date)[0];
  const load = useCallback(async () => {
    setFailed(false);
    setWeek(null);
    try {
      const { data } = await apiRequest<FoodWeek>(
        `/api/patients/${encodeURIComponent(patientId)}/food-log/week?date=${start}`,
      );
      setWeek(data);
    } catch {
      setFailed(true);
    }
  }, [patientId, start]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);

  if (failed)
    return (
      <Card className="grid gap-2 p-4">
        <p className="text-sm text-destructive" role="alert">
          {t("ADMIN_FOODLOG_WEEK_ERROR")}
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
  if (!week) return <SkeletonCard lines={3} />;
  const dash = t("ADMIN_FOODLOG_WEEK_NONE");
  const average = (m: Macro, unit: "kcal" | "g") => {
    const v = week.averages?.[m];
    if (v === undefined) return dash;
    const target = week.averageTargets?.[m];
    const text = (n: number) => `${num(n)} ${unit}`;
    return target === undefined
      ? text(v)
      : t("ADMIN_FOODLOG_WEEK_AVERAGE_VALUE", {
          value: text(v),
          target: text(target),
        });
  };
  const rows: [string, string][] = [
    [
      t("ADMIN_FOODLOG_WEEK_DAYS_LABEL"),
      t("ADMIN_FOODLOG_WEEK_DAYS_VALUE", { logged: week.daysLogged }),
    ],
    [t("ADMIN_FOODLOG_CALORIES_LABEL"), average("calories", "kcal")],
    ...MACROS.map((m): [string, string] => [t(m.label), average(m.id, "g")]),
    [
      t("ADMIN_FOODLOG_WEEK_OVER_LABEL"),
      week.daysLogged ? String(week.mealsOverTarget) : dash,
    ],
    [
      t("ADMIN_FOODLOG_WEEK_PLAN_LABEL"),
      week.loggedFromPlan ?? t("ADMIN_FOODLOG_NO_PLAN_LABEL"),
    ],
  ];
  return (
    <Card className="grid gap-3 p-4">
      <h2 className="text-base font-semibold">
        {t("ADMIN_FOODLOG_WEEK_TITLE")}
      </h2>
      <p className="text-xs text-muted-foreground">
        {t("ADMIN_FOODLOG_WEEK_AVERAGE_LABEL")}
      </p>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {rows.map(([label, value]) => (
          <div className="grid gap-0.5" key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

/**
 * Food log tab (ADM-128, ADM-129): the patient's day as the app's Today screen shows it,
 * read only. A week strip and date picker choose the day; the ERP works out totals,
 * kcal left, percent and the chips, and this only shows them.
 */
export default function FoodLogTab({
  patientId,
  today = localToday(),
}: {
  patientId: string;
  /** The clinic's today; days after it cannot be chosen. */
  today?: string;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [date, setDate] = useState<string | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  const load = useCallback(
    async (wanted: string | null) => {
      const mine = ++latest.current;
      setFailed(false);
      try {
        const { data } = await apiRequest<Answer>(
          `/api/patients/${encodeURIComponent(patientId)}/food-log${wanted ? `?date=${wanted}` : ""}`,
        );
        if (mine === latest.current) setAnswer(data);
      } catch {
        if (mine === latest.current) setFailed(true);
      }
    },
    [patientId],
  );
  useEffect(() => {
    const start = setTimeout(() => void load(date), 0);
    return () => clearTimeout(start);
  }, [load, date]);

  if (failed)
    return (
      <Card className="grid gap-2 p-4">
        <p className="text-sm text-destructive" role="alert">
          {t("ADMIN_FOODLOG_LOAD_ERROR")}
        </p>
        <div>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load(date)}
            variant="outline"
          />
        </div>
      </Card>
    );
  if (!answer) return <SkeletonCard lines={5} />;

  const { day, loggedDays } = answer;
  const week = weekOf(day.date);
  const go = (next: string) => next <= today && setDate(next);
  const none = t("ADMIN_FOODLOG_NO_TARGET_LABEL");
  const chipOf = (m: Macro) => {
    const c = day.chips?.[m];
    return c ? <Badge variant={CHIP[c].variant}>{t(CHIP[c].key)}</Badge> : null;
  };

  return (
    <div className="grid gap-4">
      <Card className="grid gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            aria-label={t("ADMIN_FOODLOG_PREVIOUS_WEEK_ARIA")}
            className="rounded-md p-1 hover:bg-muted"
            onClick={() => go(addDays(week[0], -1))}
            type="button"
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </button>
          <ul
            aria-label={t("ADMIN_FOODLOG_WEEK_ARIA")}
            className="flex flex-1 justify-between gap-1"
          >
            {week.map((d) => {
              const future = d > today;
              const selected = d === day.date;
              return (
                <li key={d}>
                  <button
                    aria-label={formatFlagDay(d)}
                    aria-pressed={selected}
                    className={`grid min-w-11 justify-items-center rounded-md px-2 py-1 text-sm ${selected ? "bg-primary text-primary-foreground" : "hover:bg-muted"} disabled:opacity-40`}
                    disabled={future}
                    onClick={() => go(d)}
                    type="button"
                  >
                    <span className="text-xs">{weekday(d)}</span>
                    <span>{Number(d.slice(8))}</span>
                    <span
                      aria-hidden="true"
                      className={`size-1.5 rounded-full ${loggedDays.includes(d) ? "bg-current" : "bg-transparent"}`}
                      data-testid={
                        loggedDays.includes(d) ? "logged-dot" : undefined
                      }
                    />
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            aria-label={t("ADMIN_FOODLOG_NEXT_WEEK_ARIA")}
            className="rounded-md p-1 hover:bg-muted disabled:opacity-40"
            disabled={addDays(week[6], 1) > today}
            onClick={() => go(addDays(week[6], 1))}
            type="button"
          >
            <ChevronRight aria-hidden="true" className="size-4" />
          </button>
          <Input
            aria-label={t("ADMIN_FOODLOG_DATE_ARIA")}
            className="w-40"
            max={today}
            onChange={(e) => e.target.value && go(e.target.value)}
            placeholder={t("ADMIN_FOODLOG_DATE_ARIA")}
            type="date"
            value={day.date}
          />
        </div>
      </Card>

      <DietPlanPanel patientId={patientId} />

      <WeekSummary date={day.date} patientId={patientId} />

      <Card className="grid gap-3 p-4">
        <h2 className="text-base font-semibold">
          {t("ADMIN_FOODLOG_CALORIES_LABEL")}
        </h2>
        {day.targets ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-lg font-semibold">
              {t("ADMIN_FOODLOG_CALORIES_VALUE", {
                eaten: num(day.totals.calories),
                target: num(day.targets.calories),
              })}
            </span>
            <span className="text-sm text-muted-foreground">
              {t("ADMIN_FOODLOG_KCAL_LEFT_LABEL", {
                left: num(day.kcalLeft ?? 0),
              })}
              {" · "}
              {t("ADMIN_FOODLOG_PERCENT_LABEL", { percent: day.percent ?? 0 })}
            </span>
            {chipOf("calories")}
          </div>
        ) : (
          <p className="text-sm">
            {t("ADMIN_FOODLOG_KCAL_EATEN", { eaten: num(day.totals.calories) })}
            {" · "}
            <span className="text-muted-foreground">{none}</span>
          </p>
        )}
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {MACROS.map((m) => (
            <div className="grid gap-0.5" key={m.id}>
              <dt className="text-xs text-muted-foreground">{t(m.label)}</dt>
              <dd className="text-sm font-medium">
                {day.targets
                  ? t("ADMIN_FOODLOG_MACRO_VALUE", {
                      eaten: day.totals[m.id],
                      target: day.targets[m.id],
                    })
                  : t("ADMIN_FOODLOG_MACRO_EATEN", { eaten: day.totals[m.id] })}
              </dd>
              {day.targets ? <dd>{chipOf(m.id)}</dd> : null}
            </div>
          ))}
        </dl>
      </Card>

      {day.meals.every((m) => m.items.length === 0) ? (
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">
            {t("ADMIN_FOODLOG_EMPTY_DAY", { date: formatFlagDay(day.date) })}
          </p>
        </Card>
      ) : (
        day.meals.map((m) => (
          <Card className="grid gap-2 p-4" key={m.key}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold">{m.name}</h3>
              <span className="text-xs text-muted-foreground">
                {m.target === null
                  ? t("ADMIN_FOODLOG_MEAL_EATEN", { eaten: num(m.eaten) })
                  : t("ADMIN_FOODLOG_MEAL_EATEN_TARGET", {
                      eaten: num(m.eaten),
                      target: num(m.target),
                    })}
              </span>
            </div>
            {m.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("ADMIN_FOODLOG_MEAL_EMPTY")}
              </p>
            ) : (
              <ul className="grid gap-1 text-sm">
                {m.items.map((i) => (
                  <li className="flex justify-between gap-3" key={i.id}>
                    <span className="break-words">
                      {i.name}
                      <span className="text-muted-foreground">
                        {" · "}
                        {i.quantity} {i.measure}
                      </span>
                    </span>
                    <span className="shrink-0">
                      {t("ADMIN_FOODLOG_ITEM_CAL", { cal: num(i.calories) })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))
      )}
      <CustomFoodsCard patientId={patientId} />
    </div>
  );
}
