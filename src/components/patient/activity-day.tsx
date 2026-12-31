"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import {
  addDays,
  clinicDateTime,
  type ActivityDay as Day,
  type DayExercise,
  type ExerciseLog,
  type GridCell,
  type WeekGrid,
} from "@/lib/patient/activity";
import { planDay } from "@/lib/patient/workout-plan";
import type { LabelTranslator, PlainUiLabelKey } from "@/types";
import { targetText } from "@/components/patient/plan-panel";
import Badge from "@/components/ui/badge";
import Button from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Drawer from "@/components/ui/drawer";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import { SkeletonBlock } from "@/components/ui/skeleton-variants";

type T = LabelTranslator;
const STATUS: Record<
  DayExercise["status"],
  readonly [PlainUiLabelKey, "success" | "neutral"]
> = {
  Done: ["ADMIN_ACTIVITY_STATUS_DONE", "success"],
  "Not done": ["ADMIN_ACTIVITY_STATUS_NOT_DONE", "neutral"],
  Pending: ["ADMIN_ACTIVITY_STATUS_PENDING", "neutral"],
};

function Failure({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { getUiLabel: t } = useUiLabels();
  return (
    <div className="grid justify-items-start gap-2" role="alert">
      <p className="text-sm">{t(errorToLabelKey(error))}</p>
      <LabelButton
        labelKey="COMMON_BUTTON_TRY_AGAIN"
        onClick={onRetry}
        variant="outline"
      />
    </div>
  );
}

/** Read-only side panel (ADM-083 AC-5): target, sets, who marked it and when, notes, history. */
function LogPanel({ log, onClose }: { log: string; onClose: () => void }) {
  const { getUiLabel: t } = useUiLabels();
  const [data, setData] = useState<ExerciseLog | null>(null);
  const [error, setError] = useState<unknown>(null);
  const load = useCallback(async () => {
    try {
      const { data: r } = await apiRequest<ExerciseLog>(
        `/api/exercise-logs/${encodeURIComponent(log)}`,
      );
      setData(r);
      setError(null);
    } catch (failure) {
      setError(failure);
    }
  }, [log]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);
  const e = data?.exercise;
  const m = e?.marking ?? null;
  // The sets as last saved: the marking's own, else the newest history entry's.
  const sets =
    m && m.sets.length
      ? m.sets
      : (data?.history.findLast((h) => h.setsAfter)?.setsAfter ?? []);
  const who = m
    ? m.markedBy === "Patient"
      ? t("ADMIN_ACTIVITY_LOG_MARKED_BY_PATIENT")
      : (m.markedByName ?? "")
    : "";
  return (
    <Drawer
      onOpenChange={(next) => !next && onClose()}
      open
      title={t("ADMIN_ACTIVITY_LOG_TITLE")}
    >
      {error ? (
        <Failure error={error} onRetry={() => void load()} />
      ) : !data || !e ? (
        <SkeletonBlock lines={5} />
      ) : (
        <div className="grid gap-4 text-sm">
          <section className="grid gap-1">
            <h3 className="text-base font-semibold">{e.name}</h3>
            <p className="text-muted-foreground">
              {[e.bodyPart, planDay(data.date), data.focus]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p>
              <span className="text-muted-foreground">
                {t("ADMIN_ACTIVITY_COLUMN_TARGET")}:{" "}
              </span>
              {targetText(e, t)}
            </p>
          </section>
          {sets.length ? (
            <section className="grid gap-1">
              <h4 className="font-medium">
                {t("ADMIN_ACTIVITY_LOG_SETS_TITLE")}
              </h4>
              <table className="w-full text-left">
                <thead>
                  <tr className="text-xs text-muted-foreground">
                    <th scope="col">{t("ADMIN_ACTIVITY_LOG_COLUMN_SET")}</th>
                    <th scope="col">{t("ADMIN_ACTIVITY_LOG_COLUMN_REPS")}</th>
                    <th scope="col">{t("ADMIN_ACTIVITY_LOG_COLUMN_KG")}</th>
                    <th scope="col">{t("ADMIN_ACTIVITY_LOG_COLUMN_TICKED")}</th>
                  </tr>
                </thead>
                <tbody>
                  {sets.map((s) => (
                    <tr key={s.set}>
                      <td>
                        {s.set}
                        {s.extra
                          ? ` · ${t("ADMIN_ACTIVITY_LOG_EXTRA_SET")}`
                          : ""}
                      </td>
                      <td>{s.reps ?? "–"}</td>
                      <td>{s.weight ?? "–"}</td>
                      <td>
                        {s.done
                          ? t("ADMIN_ACTIVITY_STATUS_DONE")
                          : t("ADMIN_ACTIVITY_STATUS_NOT_DONE")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}
          {m ? (
            <p>
              <span className="text-muted-foreground">
                {t("ADMIN_ACTIVITY_COLUMN_MARKED_BY")}:{" "}
              </span>
              {who} · {clinicDateTime(m.markedAt)}
              {m.tickedAtGym ? ` · ${t("ADMIN_ACTIVITY_LOG_AT_GYM")}` : ""}
            </p>
          ) : null}
          {e.note ? (
            <section className="grid gap-1">
              <h4 className="font-medium">{t("ADMIN_ACTIVITY_LOG_NOTES")}</h4>
              <p>{e.note}</p>
            </section>
          ) : null}
          {data.history.length ? (
            <section className="grid gap-1">
              <h4 className="font-medium">{t("ADMIN_ACTIVITY_LOG_HISTORY")}</h4>
              <ul className="grid gap-1">
                {data.history.map((h, i) => (
                  <li key={`${h.at}-${i}`}>
                    {t(
                      h.action === "undone"
                        ? "ADMIN_ACTIVITY_LOG_HISTORY_UNDONE"
                        : h.action === "changed"
                          ? "ADMIN_ACTIVITY_LOG_HISTORY_CHANGED"
                          : "ADMIN_ACTIVITY_LOG_HISTORY_MARKED",
                      {
                        who: h.byName ?? h.markedBy ?? "",
                        at: clinicDateTime(h.at),
                      },
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </Drawer>
  );
}

function ExerciseTable({
  future,
  onOpen,
  rows,
  t,
}: {
  rows: DayExercise[];
  future: boolean;
  onOpen: (log: string) => void;
  t: T;
}) {
  const dash = t("PATIENT_VALUE_NONE_LABEL");
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] text-left text-sm">
        <thead>
          <tr className="text-xs text-muted-foreground">
            {(
              [
                "ADMIN_ACTIVITY_COLUMN_EXERCISE",
                "ADMIN_ACTIVITY_COLUMN_BODY_PART",
                "ADMIN_ACTIVITY_COLUMN_TARGET",
                "ADMIN_ACTIVITY_COLUMN_DONE",
                "ADMIN_ACTIVITY_COLUMN_STATUS",
                "ADMIN_ACTIVITY_COLUMN_MARKED_BY",
                "ADMIN_ACTIVITY_COLUMN_MARKED_AT",
              ] as const
            ).map((k) => (
              <th className="px-2 py-1 font-medium" key={k} scope="col">
                {t(k)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const [statusKey, tone] = STATUS[r.status];
            const m = r.marking;
            return (
              <tr className="border-t" key={r.slot}>
                <td className="px-2 py-1.5 font-medium">
                  {m ? (
                    <button
                      className="text-left underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      onClick={() => onOpen(m.log)}
                      type="button"
                    >
                      {r.name}
                    </button>
                  ) : (
                    r.name
                  )}
                </td>
                <td className="px-2 py-1.5">{r.bodyPart ?? dash}</td>
                <td className="px-2 py-1.5">{targetText(r, t)}</td>
                <td className="px-2 py-1.5">
                  {m
                    ? m.setsTotal > 1
                      ? t("ADMIN_ACTIVITY_SETS_OF", {
                          done: m.setsDone,
                          total: m.setsTotal,
                        })
                      : t("ADMIN_ACTIVITY_STATUS_DONE")
                    : dash}
                </td>
                <td className="px-2 py-1.5">
                  {future ? dash : <Badge variant={tone}>{t(statusKey)}</Badge>}
                </td>
                <td className="px-2 py-1.5">
                  {m
                    ? m.markedBy === "Patient"
                      ? t("ADMIN_ACTIVITY_LOG_MARKED_BY_PATIENT")
                      : (m.markedByName ?? dash)
                    : dash}
                </td>
                <td className="px-2 py-1.5">
                  {m ? clinicDateTime(m.markedAt) : dash}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function DayView({
  date,
  patientId,
  today,
}: {
  patientId: string;
  date: string;
  today: string;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [day, setDay] = useState<Day | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [log, setLog] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      const { data } = await apiRequest<Day>(
        `/api/patients/${encodeURIComponent(patientId)}/activity-day`,
        { params: { date } },
      );
      setDay(data);
      setError(null);
    } catch (failure) {
      setDay(null);
      setError(failure);
    }
  }, [patientId, date]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);
  if (error) return <Failure error={error} onRetry={() => void load()} />;
  if (!day) return <SkeletonBlock lines={5} />;
  const future = date > today;
  const nothing = !day.trainer.length && !day.personal.length;
  return (
    <div className="grid gap-3">
      {day.restDay ? (
        <p className="font-medium">{t("ADMIN_ACTIVITY_DAY_REST")}</p>
      ) : day.summary.total > 0 ? (
        <p className="font-medium">
          {day.focus ? `${day.focus} · ` : ""}
          {t("ADMIN_ACTIVITY_DAY_SUMMARY", {
            done: day.summary.done,
            total: day.summary.total,
            percent: day.summary.percent ?? 0,
          })}
        </p>
      ) : null}
      {nothing && !day.restDay ? (
        <p className="text-sm text-muted-foreground">
          {t("ADMIN_ACTIVITY_DAY_EMPTY")}
        </p>
      ) : null}
      {day.trainer.length ? (
        <section className="grid gap-1">
          <h3 className="font-medium">
            {t("ADMIN_ACTIVITY_TRAINER_EXERCISES_TITLE")}
          </h3>
          <ExerciseTable
            future={future}
            onOpen={setLog}
            rows={day.trainer}
            t={t}
          />
        </section>
      ) : null}
      {day.personal.length ? (
        <section className="grid gap-1">
          <h3 className="font-medium">
            {t("ADMIN_ACTIVITY_PERSONAL_TITLE")}{" "}
            <span className="text-xs font-normal text-muted-foreground">
              ({t("ADMIN_ACTIVITY_SET_BY_PATIENT")})
            </span>
          </h3>
          <ExerciseTable
            future={future}
            onOpen={setLog}
            rows={day.personal}
            t={t}
          />
        </section>
      ) : null}
      {log ? <LogPanel log={log} onClose={() => setLog(null)} /> : null}
    </div>
  );
}

const CELL: Record<
  Exclude<GridCell, null>,
  readonly [string, PlainUiLabelKey]
> = {
  done: ["✓", "ADMIN_ACTIVITY_STATUS_DONE"],
  not_done: ["–", "ADMIN_ACTIVITY_STATUS_NOT_DONE"],
  pending: ["·", "ADMIN_ACTIVITY_STATUS_PENDING"],
  planned: ["", "ADMIN_ACTIVITY_STATUS_PLANNED"],
  rest: ["", "ADMIN_ACTIVITY_WEEK_REST"],
};

function WeekView({ date, patientId }: { patientId: string; date: string }) {
  const { getUiLabel: t } = useUiLabels();
  const [grid, setGrid] = useState<WeekGrid | null>(null);
  const [error, setError] = useState<unknown>(null);
  const load = useCallback(async () => {
    try {
      const { data } = await apiRequest<WeekGrid>(
        `/api/patients/${encodeURIComponent(patientId)}/week-grid`,
        { params: { date } },
      );
      setGrid(data);
      setError(null);
    } catch (failure) {
      setGrid(null);
      setError(failure);
    }
  }, [patientId, date]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);
  if (error) return <Failure error={error} onRetry={() => void load()} />;
  if (!grid) return <SkeletonBlock lines={5} />;
  const dash = t("PATIENT_VALUE_NONE_LABEL");
  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium">
        {grid.week.total
          ? t("ADMIN_ACTIVITY_DAY_SUMMARY", {
              done: grid.week.done,
              total: grid.week.total,
              percent: grid.week.percent ?? 0,
            })
          : t("ADMIN_ACTIVITY_DAY_EMPTY")}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead>
            <tr className="text-xs text-muted-foreground">
              <th className="px-2 py-1 font-medium" scope="col">
                {t("ADMIN_ACTIVITY_COLUMN_EXERCISE")}
              </th>
              {grid.days.map((d) => (
                <th
                  className="px-2 py-1 text-center font-medium"
                  key={d.date}
                  scope="col"
                >
                  {d.weekday.slice(0, 3)}
                  <br />
                  {d.percent === null ? dash : `${d.percent}%`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.rows.map((r) => (
              <tr className="border-t" key={r.id}>
                <th className="px-2 py-1.5 text-left font-medium" scope="row">
                  {r.name}
                  {r.personal ? (
                    <span className="block text-xs font-normal text-muted-foreground">
                      {t("ADMIN_ACTIVITY_SET_BY_PATIENT")}
                    </span>
                  ) : null}
                </th>
                {r.cells.map((c, i) => (
                  <td
                    aria-label={c ? t(CELL[c][1]) : undefined}
                    className="px-2 py-1.5 text-center"
                    key={grid.days[i]?.date ?? i}
                  >
                    {c === "rest"
                      ? t("ADMIN_ACTIVITY_WEEK_REST")
                      : c
                        ? CELL[c][0]
                        : ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Day view and Week view of the Activity tab (ADM-083), read only: the ERP's `activity_day`
 * and `week_grid`, and a side panel from `exercise_log`. There is no marking, undo or edit.
 */
export default function ActivityDay({
  fixedMode,
  patientId,
  today,
}: {
  patientId: string;
  /** The clinic's day (`patient_summary.today`). */
  today: string;
  /** The Endocrinologist's Today and Week sub-tabs choose the view; the toggle is then hidden. */
  fixedMode?: "day" | "week";
}) {
  const { getUiLabel: t } = useUiLabels();
  const [date, setDate] = useState(today);
  const [chosen, setMode] = useState<"day" | "week">("day");
  const mode = fixedMode ?? chosen;
  return (
    <Card className="grid gap-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          aria-label={t("ADMIN_ACTIVITY_DATE_PREV_ARIA")}
          onClick={() => setDate(addDays(date, mode === "week" ? -7 : -1))}
          size="sm"
          type="button"
          variant="outline"
        >
          ‹
        </Button>
        <Input
          aria-label={t("ADMIN_ACTIVITY_DATE_ARIA")}
          className="h-9 w-auto"
          onChange={(e) => e.target.value && setDate(e.target.value)}
          placeholder={t("ADMIN_ACTIVITY_DATE_PLACEHOLDER")}
          type="date"
          value={date}
        />
        <Button
          aria-label={t("ADMIN_ACTIVITY_DATE_NEXT_ARIA")}
          onClick={() => setDate(addDays(date, mode === "week" ? 7 : 1))}
          size="sm"
          type="button"
          variant="outline"
        >
          ›
        </Button>
        {fixedMode ? null : (
          <div
            className={`ml-auto flex gap-2${fixedMode ? "hidden" : ""}`}
            role="group"
          >
            {(
              [
                ["day", "ADMIN_ACTIVITY_DAY_TOGGLE"],
                ["week", "ADMIN_ACTIVITY_WEEK_TOGGLE"],
              ] as const
            ).map(([id, label]) => (
              <button
                aria-pressed={mode === id}
                className={`rounded-md border px-3 py-1 text-sm ${mode === id ? "bg-primary text-primary-foreground" : ""}`}
                key={id}
                onClick={() => setMode(id)}
                type="button"
              >
                {t(label)}
              </button>
            ))}
          </div>
        )}
      </div>
      {mode === "day" ? (
        <DayView date={date} key={date} patientId={patientId} today={today} />
      ) : (
        <WeekView date={date} key={date} patientId={patientId} />
      )}
    </Card>
  );
}
