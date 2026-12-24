"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { addDays } from "@/lib/trainer/marking-rules";
import { shortDay, weekCaption } from "@/lib/trainer/plan-builder";
import type { GridCell, Progress } from "@/lib/trainer/progress";
import { Card } from "@/components/ui/card";
import { LineChart } from "@/components/ui/charts";
import LabelButton from "@/components/ui/label-button";
import { SkeletonTable } from "@/components/ui/skeleton-variants";

const weekday = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    timeZone: "UTC",
  });
const CELL = {
  done: ["✓", "TRAINER_PROGRESS_CELL_DONE"],
  not_done: ["–", "TRAINER_PROGRESS_CELL_NOT_DONE"],
  pending: ["", "TRAINER_PROGRESS_CELL_PENDING"],
  rest: ["", "TRAINER_PROGRESS_CELL_REST"],
} as const;

/**
 * The Progress tab (TRN-011): the week grid, plan completion per week and overall, and the
 * heaviest weight per session for weight exercises. The ERP does the counting (trainer exercises
 * only; personal exercises and rest days never count).
 */
export default function TrainerProgress({ patientId }: { patientId: string }) {
  const { getUiLabel: t } = useUiLabels();
  const [weekOf, setWeekOf] = useState<string | null>(null);
  const [plan, setPlan] = useState<string | null>(null);
  const [data, setData] = useState<Progress | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const { data: d } = await apiRequest<Progress>("/api/trainer/progress", {
        params: {
          patient: patientId,
          ...(weekOf ? { weekOf } : {}),
          ...(plan ? { plan } : {}),
        },
      });
      setData(d);
    } catch {
      setFailed(true);
    }
  }, [patientId, weekOf, plan]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);

  if (failed)
    return (
      <div className="grid justify-items-start gap-3" role="alert">
        <p className="text-sm">{t("TRAINER_PROGRESS_ERROR")}</p>
        <LabelButton
          labelKey="COMMON_BUTTON_TRY_AGAIN"
          onClick={() => void load()}
          variant="outline"
        />
      </div>
    );
  if (!data) return <SkeletonTable columns={4} />;
  if (!data.plan && data.grid.rows.length === 0 && !data.pastPlans.length)
    return (
      <p className="text-sm text-muted-foreground">
        {t("TRAINER_PROGRESS_EMPTY")}
      </p>
    );

  const { grid } = data;
  const dates = weekCaption(grid.start, 1);
  const done = data.plan?.completion;
  const cellText = (c: GridCell) =>
    c === null
      ? t("TRAINER_PROGRESS_CELL_NOT_PLANNED")
      : t(CELL[c][1] as never);

  return (
    <div className="grid min-w-0 gap-4">
      {data.plan ? (
        <Card className="grid gap-3 p-4">
          <h2 className="text-base font-semibold">
            {t("TRAINER_PROGRESS_COMPLETION_TITLE")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("TRAINER_PROGRESS_PLAN_LINE", {
              plan: data.plan.name ?? t("TRAINER_PROGRESS_NO_NAME"),
              dates: `${shortDay(data.plan.startDate)} – ${shortDay(data.plan.endDate)}`,
            })}
          </p>
          <p className="text-sm font-medium">
            {done?.percent === null || done === undefined
              ? t("TRAINER_PROGRESS_OVERALL_NONE")
              : t("TRAINER_PROGRESS_OVERALL", { percent: done.percent })}
            {done ? (
              <span className="font-normal text-muted-foreground">
                {" · "}
                {t("TRAINER_PROGRESS_COUNT", {
                  done: done.done,
                  total: done.planned,
                })}
              </span>
            ) : null}
          </p>
          <ul className="grid gap-1 text-sm">
            {done?.weeks.map((w) => (
              <li className="flex flex-wrap gap-x-3" key={w.week}>
                <span className="w-16 font-medium">
                  {t("TRAINER_PROGRESS_WEEK_ROW", { week: w.week })}
                </span>
                <span>
                  {w.percent === null
                    ? t("TRAINER_PROGRESS_WEEK_NOT_STARTED")
                    : t("TRAINER_PROGRESS_WEEK_PERCENT", {
                        percent: w.percent,
                      })}
                </span>
                {w.percent === null ? null : (
                  <span className="text-muted-foreground">
                    {t("TRAINER_PROGRESS_COUNT", {
                      done: w.done,
                      total: w.planned,
                    })}
                  </span>
                )}
              </li>
            ))}
          </ul>
          {plan ? (
            <div>
              <LabelButton
                labelKey="TRAINER_PROGRESS_PAST_BACK"
                onClick={() => {
                  setPlan(null);
                  setWeekOf(null);
                }}
                variant="outline"
              />
            </div>
          ) : null}
        </Card>
      ) : null}

      <section className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <LabelButton
            labelKey="TRAINER_PROGRESS_WEEK_PREV"
            onClick={() => setWeekOf(addDays(grid.start, -7))}
            variant="outline"
          />
          <h2 className="text-sm font-semibold">
            {t("TRAINER_PROGRESS_WEEK_CAPTION", { dates })}
          </h2>
          <LabelButton
            labelKey="TRAINER_PROGRESS_WEEK_NEXT"
            onClick={() => setWeekOf(addDays(grid.start, 7))}
            variant="outline"
          />
        </div>
        {grid.rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("TRAINER_PROGRESS_GRID_EMPTY")}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table
              aria-label={t("TRAINER_PROGRESS_GRID_ARIA", { dates })}
              className="w-full min-w-[34rem] text-left text-sm"
            >
              <thead>
                <tr className="border-b border-border">
                  <th
                    className="sticky left-0 bg-card px-2 py-2 font-medium"
                    scope="col"
                  >
                    {t("TRAINER_PROGRESS_COLUMN_EXERCISE")}
                  </th>
                  {grid.days.map((d) => (
                    <th
                      className="px-2 py-2 text-center font-medium"
                      key={d.date}
                      scope="col"
                    >
                      {weekday(d.date)}
                      <span className="block text-xs font-normal text-muted-foreground">
                        {shortDay(d.date)}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {grid.rows.map((r) => (
                  <tr className="border-b border-border" key={r.exercise}>
                    <th
                      className="sticky left-0 bg-card px-2 py-2 font-medium"
                      scope="row"
                    >
                      {r.exercise}
                    </th>
                    {r.cells.map((c, i) => (
                      <td
                        className="px-2 py-2 text-center"
                        key={grid.days[i]?.date ?? i}
                        title={cellText(c)}
                      >
                        <span aria-label={cellText(c)} role="img">
                          {c === "rest"
                            ? t("TRAINER_PROGRESS_CELL_REST")
                            : c
                              ? CELL[c][0]
                              : ""}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {data.weight.length ? (
        <section className="grid gap-3">
          <h2 className="text-base font-semibold">
            {t("TRAINER_PROGRESS_WEIGHT_TITLE")}
          </h2>
          {data.weight.map((s) => {
            const title = t("TRAINER_PROGRESS_CHART_TITLE", {
              exercise: s.exercise,
            });
            return s.points.length === 0 ? (
              <div className="grid gap-1" key={s.exercise}>
                <p className="text-sm font-medium">{title}</p>
                <p className="text-sm text-muted-foreground">
                  {t("TRAINER_PROGRESS_CHART_NONE")}
                </p>
              </div>
            ) : (
              <div className="grid gap-2" key={s.exercise}>
                <LineChart
                  data={s.points.map((p) => ({
                    label: shortDay(p.date),
                    value: Math.round(p.weight * 10) / 10,
                  }))}
                  title={title}
                />
                <details className="text-sm">
                  <summary className="cursor-pointer">
                    {t("TRAINER_PROGRESS_TABLE_SHOW")}
                  </summary>
                  <table className="mt-2 w-full max-w-sm text-left">
                    <thead>
                      <tr>
                        <th scope="col">{t("TRAINER_PROGRESS_TABLE_DATE")}</th>
                        <th scope="col">
                          {t("TRAINER_PROGRESS_TABLE_WEIGHT")}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {s.points.map((p) => (
                        <tr key={p.date}>
                          <td>{shortDay(p.date)}</td>
                          <td>{p.weight.toFixed(1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              </div>
            );
          })}
        </section>
      ) : null}

      {data.pastPlans.length ? (
        <section className="grid gap-2">
          <h2 className="text-base font-semibold">
            {t("TRAINER_PROGRESS_PAST_TITLE")}
          </h2>
          <ul className="grid gap-2">
            {data.pastPlans.map((p) => (
              <li
                className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-border p-2 text-sm"
                key={p.id}
              >
                <span className="font-medium">
                  {t("TRAINER_PROGRESS_PAST_ROW", {
                    plan: p.name ?? t("TRAINER_PROGRESS_NO_NAME"),
                    dates: `${shortDay(p.startDate)} – ${shortDay(p.endDate)}`,
                  })}
                </span>
                <span className="text-muted-foreground">
                  {p.percent === null
                    ? t("TRAINER_PROGRESS_PAST_NONE")
                    : t("TRAINER_PROGRESS_PAST_PERCENT", {
                        percent: p.percent,
                      })}
                </span>
                <button
                  aria-label={t("TRAINER_PROGRESS_PAST_VIEW_ARIA", {
                    plan: p.name ?? t("TRAINER_PROGRESS_NO_NAME"),
                  })}
                  className="min-h-11 cursor-pointer text-primary underline md:min-h-8"
                  onClick={() => {
                    setPlan(p.id);
                    setWeekOf(p.startDate);
                  }}
                  type="button"
                >
                  {t("TRAINER_PROGRESS_PAST_VIEW")}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
