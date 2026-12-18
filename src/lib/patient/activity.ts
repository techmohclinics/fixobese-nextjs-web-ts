import { z } from "zod";

/** The Admin Activity tab's reads (ADM-081, ADM-083; guide v4 `portal.activity.*`, `exercise_logs.exercise_log`). */

const completion = z.object({ percent: z.number().nullable() });
const figures = z.object({
  done: z.number(),
  planned: z.number(),
  percent: z.number().nullable(),
  days: z.number(),
});
const summarySchema = z.object({
  today: z.string(),
  status: z.string(),
  days_left: z.number().nullable(),
  last_7_days: figures,
  last_activity: z.string().nullable(),
  plan: z
    .object({
      plan: z.string(),
      plan_name: z.string(),
      start_date: z.string(),
      end_date: z.string(),
      week: z.number().nullable(),
      weeks: z.number(),
      completion,
    })
    .nullable(),
});
export type PlanBadge = "Active" | "Ending soon" | "Finished" | "No plan";
const BADGES: PlanBadge[] = ["Active", "Ending soon", "Finished", "No plan"];
export type ActivitySummary = {
  /** The clinic's day (Asia/Kolkata) the figures are for. */
  today: string;
  status: PlanBadge;
  daysLeft: number | null;
  last7: { percent: number | null; planned: number };
  lastActivity: string | null;
  plan: {
    id: string;
    name: string;
    start: string;
    end: string;
    week: number | null;
    weeks: number;
  } | null;
};
export const mapActivitySummary = (data: unknown): ActivitySummary => {
  const d = summarySchema.parse(data);
  return {
    today: d.today,
    status: BADGES.find((b) => b === d.status) ?? "No plan",
    daysLeft: d.days_left,
    last7: { percent: d.last_7_days.percent, planned: d.last_7_days.planned },
    lastActivity: d.last_activity,
    plan: d.plan && {
      id: d.plan.plan,
      name: d.plan.plan_name,
      start: d.plan.start_date,
      end: d.plan.end_date,
      week: d.plan.week,
      weeks: d.plan.weeks,
    },
  };
};

const loggedSet = z.object({
  set: z.number(),
  done: z.boolean(),
  extra: z.boolean(),
  reps: z.number().nullable().optional(),
  weight: z.number().nullable().optional(),
  duration: z.number().nullable().optional(),
});
const marking = z.object({
  log: z.string(),
  marked_at: z.string(),
  marked_by: z.string(),
  marked_by_name: z.string().nullable(),
  ticked_at_gym: z.boolean(),
  sets_done: z.number(),
  sets_total: z.number(),
  sets: z.array(loggedSet).optional(),
});
const dayExercise = z.object({
  slot: z.string(),
  source: z.string(),
  exercise_name: z.string(),
  body_part: z.string().nullable(),
  tracking: z.string().nullable(),
  sets: z.number().nullable().optional(),
  reps: z.number().nullable().optional(),
  weight: z.number().nullable().optional(),
  duration: z.number().nullable().optional(),
  note: z.string().nullable(),
  status: z.string(),
  scheduled: z.boolean(),
  marking: marking.nullable(),
});
export type LoggedSet = {
  set: number;
  done: boolean;
  extra: boolean;
  reps: number | null;
  weight: number | null;
  duration: number | null;
};
export type DayExercise = {
  slot: string;
  personal: boolean;
  name: string;
  bodyPart: string | null;
  sets: number | null;
  reps: number | null;
  weight: number | null;
  /** Minutes. */
  duration: number | null;
  note: string | null;
  status: "Done" | "Not done" | "Pending";
  marking: {
    log: string;
    markedAt: string;
    markedBy: "Trainer" | "Patient";
    markedByName: string | null;
    tickedAtGym: boolean;
    setsDone: number;
    setsTotal: number;
    sets: LoggedSet[];
  } | null;
};
const toSet = (s: z.infer<typeof loggedSet>): LoggedSet => ({
  set: s.set,
  done: s.done,
  extra: s.extra,
  reps: s.reps ?? null,
  weight: s.weight ?? null,
  duration: s.duration ?? null,
});
const toExercise = (e: z.infer<typeof dayExercise>): DayExercise => ({
  slot: e.slot,
  personal: e.source === "Personal",
  name: e.exercise_name,
  bodyPart: e.body_part,
  sets: e.sets ?? null,
  reps: e.reps ?? null,
  weight: e.weight ?? null,
  duration: e.duration ?? null,
  note: e.note,
  status:
    e.status === "Done"
      ? "Done"
      : e.status === "Not done"
        ? "Not done"
        : "Pending",
  marking: e.marking && {
    log: e.marking.log,
    markedAt: e.marking.marked_at,
    markedBy: e.marking.marked_by === "Patient" ? "Patient" : "Trainer",
    markedByName: e.marking.marked_by_name,
    tickedAtGym: e.marking.ticked_at_gym,
    setsDone: e.marking.sets_done,
    setsTotal: e.marking.sets_total,
    sets: (e.marking.sets ?? []).map(toSet),
  },
});

const daySchema = z.object({
  date: z.string(),
  summary: z.object({
    done: z.number(),
    total: z.number(),
    percent: z.number().nullable(),
  }),
  day: z.object({
    plan_name: z.string().nullable(),
    rest_day: z.boolean(),
    focus: z.string().nullable(),
    trainer_exercises: z.array(dayExercise),
    personal_exercises: z.array(dayExercise),
  }),
});
export type ActivityDay = {
  date: string;
  summary: { done: number; total: number; percent: number | null };
  planName: string | null;
  restDay: boolean;
  focus: string | null;
  trainer: DayExercise[];
  personal: DayExercise[];
};
export const mapActivityDay = (data: unknown): ActivityDay => {
  const d = daySchema.parse(data);
  return {
    date: d.date,
    summary: d.summary,
    planName: d.day.plan_name,
    restDay: d.day.rest_day,
    focus: d.day.focus,
    // A marking whose slot the plan no longer holds is kept in the ERP's list but not counted.
    trainer: d.day.trainer_exercises.map(toExercise),
    personal: d.day.personal_exercises.map(toExercise),
  };
};

export type GridCell =
  "done" | "not_done" | "pending" | "planned" | "rest" | null;
const CELLS = ["done", "not_done", "pending", "planned", "rest"];
const gridSchema = z.object({
  start: z.string(),
  end: z.string(),
  days: z.array(
    z.object({
      date: z.string(),
      weekday: z.string(),
      rest_day: z.boolean(),
      done: z.number(),
      total: z.number(),
      percent: z.number().nullable(),
      is_today: z.boolean(),
      is_future: z.boolean(),
    }),
  ),
  rows: z.array(
    z.object({
      source: z.string(),
      exercise: z.string(),
      exercise_name: z.string(),
      body_part: z.string().nullable(),
      cells: z.array(z.string().nullable()),
    }),
  ),
  week: z.object({
    done: z.number(),
    total: z.number(),
    percent: z.number().nullable(),
  }),
});
export type WeekGrid = {
  start: string;
  end: string;
  days: {
    date: string;
    weekday: string;
    restDay: boolean;
    done: number;
    total: number;
    percent: number | null;
    isToday: boolean;
  }[];
  rows: {
    id: string;
    name: string;
    bodyPart: string | null;
    personal: boolean;
    cells: GridCell[];
  }[];
  week: { done: number; total: number; percent: number | null };
};
export const mapWeekGrid = (data: unknown): WeekGrid => {
  const d = gridSchema.parse(data);
  return {
    start: d.start,
    end: d.end,
    days: d.days.map((x) => ({
      date: x.date,
      weekday: x.weekday,
      restDay: x.rest_day,
      done: x.done,
      total: x.total,
      percent: x.percent,
      isToday: x.is_today,
    })),
    rows: d.rows.map((r) => ({
      id: `${r.source}:${r.exercise}`,
      name: r.exercise_name,
      bodyPart: r.body_part,
      personal: r.source === "Personal",
      cells: r.cells.map((c) =>
        c && CELLS.includes(c) ? (c as GridCell) : null,
      ),
    })),
    week: d.week,
  };
};

const logSchema = z.object({
  date: z.string(),
  focus: z.string().nullable(),
  week: z.number().nullable(),
  day: z.number().nullable(),
  exercise: dayExercise,
  history: z.array(
    z.object({
      action: z.string(),
      at: z.string(),
      by_name: z.string().nullable(),
      marked_by: z.string().nullable(),
      replaced: z.boolean(),
      sets_before: z.array(loggedSet).nullable(),
      sets_after: z.array(loggedSet).nullable(),
    }),
  ),
});
export type ExerciseLog = {
  date: string;
  focus: string | null;
  week: number | null;
  day: number | null;
  exercise: DayExercise;
  history: {
    action: "marked" | "changed" | "undone";
    at: string;
    byName: string | null;
    markedBy: string | null;
    replaced: boolean;
    setsBefore: LoggedSet[] | null;
    setsAfter: LoggedSet[] | null;
  }[];
};
export const mapExerciseLog = (data: unknown): ExerciseLog => {
  const d = logSchema.parse(data);
  return {
    date: d.date,
    focus: d.focus,
    week: d.week,
    day: d.day,
    exercise: toExercise(d.exercise),
    history: d.history.map((h) => ({
      action:
        h.action === "changed" || h.action === "undone" ? h.action : "marked",
      at: h.at,
      byName: h.by_name,
      markedBy: h.marked_by,
      replaced: h.replaced,
      setsBefore: h.sets_before && h.sets_before.map(toSet),
      setsAfter: h.sets_after && h.sets_after.map(toSet),
    })),
  };
};

export const isDate = (v: string | null): v is string =>
  v !== null && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** `16 Dec 2026, 08:42` in clinic time (Asia/Kolkata) from a UTC ISO time. */
export function clinicDateTime(iso: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  }).formatToParts(new Date(iso));
  const p = (t: string) => parts.find((x) => x.type === t)?.value ?? "";
  return `${p("day")} ${p("month")} ${p("year")}, ${p("hour")}:${p("minute")}`;
}

/** The day `n` days from a `YYYY-MM-DD` date, as `YYYY-MM-DD` (no time zone involved). */
export function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
