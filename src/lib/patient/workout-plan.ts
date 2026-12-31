import { z } from "zod";

const summary = {
  id: z.string(),
  plan_name: z.string(),
  status: z.string(),
  start_date: z.string(),
  end_date: z.string(),
  weeks: z.number(),
  trainer_name: z.string().nullable(),
  published_on: z.string().nullable(),
  ended_on: z.string().nullable(),
  end_reason: z.string().nullable(),
};
const exercise = z.object({
  exercise_name: z.string(),
  body_part: z.string().nullable(),
  tracking: z.string(),
  sets: z.number().nullable(),
  reps: z.number().nullable(),
  weight: z.number().nullable(),
  duration: z.number().nullable(),
  note: z.string().nullable(),
});
const planFull = z.object({
  ...summary,
  modified: z.string(),
  can_end: z.boolean().optional(),
  can_extend: z.boolean().optional(),
  created_by: z.string().nullable(),
  edited_by: z.string().nullable(),
  plan_weeks: z.array(
    z.object({
      week: z.number(),
      start: z.string(),
      end: z.string(),
      days: z.array(
        z.object({
          day: z.number(),
          date: z.string(),
          weekday: z.string(),
          focus: z.string().nullable(),
          rest: z.boolean(),
          exercises: z.array(exercise),
        }),
      ),
    }),
  ),
});

export type PlanExercise = {
  name: string;
  bodyPart: string | null;
  sets: number | null;
  reps: number | null;
  weight: number | null;
  /** Minutes. */
  duration: number | null;
  note: string | null;
};
export type PlanSummary = {
  id: string;
  name: string;
  status: "Draft" | "Published";
  startDate: string;
  endDate: string;
  weeks: number;
  trainer: string | null;
  publishedOn: string | null;
  endedOn: string | null;
};
export type PlanDay = {
  day: number;
  date: string;
  weekday: string;
  focus: string | null;
  rest: boolean;
  exercises: PlanExercise[];
};
export type PlanDetail = PlanSummary & {
  createdBy: string | null;
  /** The version to send back when ending or extending. */
  modified: string;
  /** The ERP's answer (guide v4); undefined from an older server. */
  canEnd?: boolean;
  canExtend?: boolean;
  weekList: { week: number; start: string; end: string; days: PlanDay[] }[];
};

const toSummary = (p: z.infer<z.ZodObject<typeof summary>>): PlanSummary => ({
  id: p.id,
  name: p.plan_name,
  status: p.status === "Draft" ? "Draft" : "Published",
  startDate: p.start_date,
  endDate: p.end_date,
  weeks: p.weeks,
  trainer: p.trainer_name,
  publishedOn: p.published_on,
  endedOn: p.ended_on,
});
const toExercise = (e: z.infer<typeof exercise>): PlanExercise => ({
  name: e.exercise_name,
  bodyPart: e.body_part,
  sets: e.sets,
  reps: e.reps,
  weight: e.weight,
  duration: e.duration,
  note: e.note,
});

/** `portal.activity.past_plans`: how much of each ended plan was done, by plan id. */
export type PastPlanCompletion = {
  id: string;
  /** Percent of the planned exercises done up to the end; null when nothing was planned. */
  percent: number | null;
};
export const mapPastPlans = (data: unknown): PastPlanCompletion[] =>
  z
    .object({
      plans: z.array(
        z.object({
          id: z.string(),
          completion: z.object({ percent: z.number().nullable() }),
        }),
      ),
    })
    .parse(data)
    .plans.map((p) => ({ id: p.id, percent: p.completion.percent }));

export const mapPlans = (data: unknown): PlanSummary[] =>
  z
    .object({ plans: z.array(z.object(summary)) })
    .parse(data)
    .plans.map(toSummary);
export const mapPlan = (data: unknown): PlanDetail => {
  const p = planFull.parse(data);
  return {
    ...toSummary(p),
    createdBy: p.created_by,
    modified: p.modified,
    canEnd: p.can_end,
    canExtend: p.can_extend,
    weekList: p.plan_weeks.map((w) => ({
      week: w.week,
      start: w.start,
      end: w.end,
      days: w.days.map((d) => ({
        day: d.day,
        date: d.date,
        weekday: d.weekday,
        focus: d.focus,
        rest: d.rest,
        exercises: d.exercises.map(toExercise),
      })),
    })),
  };
};

const personal = {
  exercise_name: z.string(),
  body_part: z.string().nullable(),
  days: z.array(z.number()),
  day_names: z.array(z.string()),
  sets: z.number().nullable(),
  reps: z.number().nullable(),
  weight: z.number().nullable(),
  duration: z.number().nullable(),
  note: z.string().nullable(),
  added_on: z.string(),
  changed_on: z.string(),
  id: z.string(),
};
export type PersonalItem = PlanExercise & {
  id: string;
  days: number[];
  dayNames: string[];
  addedOn: string;
  changedOn: string;
  removedOn?: string;
};
export type PersonalPlan = {
  enabled: boolean;
  exercises: PersonalItem[];
  removed: PersonalItem[];
};
const toPersonal = (
  e: z.infer<z.ZodObject<typeof personal>>,
  removedOn?: string,
): PersonalItem => ({
  ...toExercise({ ...e, tracking: "" }),
  id: e.id,
  days: e.days,
  dayNames: e.day_names,
  addedOn: e.added_on,
  changedOn: e.changed_on,
  ...(removedOn ? { removedOn } : {}),
});
/** `portal.personal_plan.personal_plan`: what the patient added to their own plan; staff only read it. */
export const mapPersonalPlan = (data: unknown): PersonalPlan => {
  const d = z
    .object({
      enabled: z.boolean(),
      exercises: z.array(z.object(personal)),
      removed: z.array(z.object({ ...personal, removed_on: z.string() })),
    })
    .parse(data);
  return {
    enabled: d.enabled,
    exercises: d.exercises.map((e) => toPersonal(e)),
    removed: d.removed.map((e) => toPersonal(e, e.removed_on)),
  };
};

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const parts = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return { y, d: Number(d), m: MONTHS[Number(m) - 1] ?? "" };
};
/** `2026-10-20` as `20 Oct 2026`. */
export const planDay = (iso: string) => {
  const p = parts(iso);
  return `${p.d} ${p.m} ${p.y}`;
};
/** A week's range: `20 – 26 Oct`, or `28 Oct – 3 Nov` across months. */
export const weekRange = (start: string, end: string) => {
  const a = parts(start);
  const b = parts(end);
  return a.m === b.m
    ? `${a.d} – ${b.d} ${b.m}`
    : `${a.d} ${a.m} – ${b.d} ${b.m}`;
};

export type PlanPhase = "queued" | "running" | "finished" | "ended_early";
/** Where a published plan is today (clinic day `YYYY-MM-DD`); the ERP stores only dates. */
export const planPhase = (p: PlanSummary, today: string): PlanPhase =>
  p.endedOn && p.endedOn <= today
    ? "ended_early"
    : p.startDate > today
      ? "queued"
      : p.endDate < today
        ? "finished"
        : "running";
