import { z } from "zod";
import { TRACKING } from "@/lib/trainer/marking";
import {
  addDays,
  MAX_REPS,
  MAX_WEIGHT,
  usesDuration,
  usesReps,
  usesWeight,
  type Tracking,
} from "@/lib/trainer/marking-rules";

export const MAX_PLAN_NAME = 40;
export const MAX_NOTE = 300;
export const MAX_DAY_EXERCISES = 15;
export const MAX_SETS_PLANNED = 10;
export const MAX_DURATION_MINUTES = 300;
export const MIN_WEEKS = 1;
export const MAX_WEEKS = 12;

/* ---------- what the ERP sends ---------- */
const int = z.number().int();
const exerciseOut = z.object({
  row: z.string().nullable().optional(),
  exercise: z.string(),
  exercise_name: z.string(),
  body_part: z.string().nullable(),
  tracking: z.string().nullable(),
  sets: z.number().nullable(),
  reps: z.number().nullable(),
  weight: z.number().nullable(),
  duration: z.number().nullable(),
  note: z.string().nullable(),
});
const dayOut = z.object({
  day: int,
  date: z.string(),
  weekday: z.string(),
  focus: z.string().nullable(),
  rest: z.boolean(),
  exercises: z.array(exerciseOut),
});
const planOut = z.object({
  id: z.string(),
  patient: z.string(),
  plan_name: z.string(),
  status: z.string(),
  start_date: z.string(),
  end_date: z.string(),
  weeks: int,
  modified: z.string(),
  trainer_name: z.string().nullable().optional(),
  edited_by: z.string().nullable().optional(),
  edited_by_admin: z.boolean().optional(),
  can_edit_from: z.string().nullable().optional(),
  can_end: z.boolean().optional(),
  can_extend: z.boolean().optional(),
  ended_on: z.string().nullable().optional(),
  plan_weeks: z.array(
    z.object({
      week: int,
      start: z.string(),
      end: z.string(),
      days: z.array(dayOut),
    }),
  ),
});

export type BuilderExercise = {
  /** The ERP's row name: sent back on an edit so the row keeps its markings. */
  row: string | null;
  exercise: string;
  name: string;
  bodyPart: string | null;
  tracking: Tracking | null;
  sets: number | null;
  reps: number | null;
  weight: number | null;
  /** Minutes. */
  duration: number | null;
  note: string | null;
};
export type BuilderDay = {
  week: number;
  day: number;
  date: string;
  weekday: string;
  rest: boolean;
  focus: string | null;
  exercises: BuilderExercise[];
};
export type BuilderPlan = {
  id: string;
  patient: string;
  name: string;
  status: "Draft" | "Published";
  startDate: string;
  endDate: string;
  weeks: number;
  /** Send back unchanged with a save, publish, edit, end or extend. */
  modified: string;
  trainerName: string | null;
  editedBy: string | null;
  editedByAdmin: boolean;
  /** First date an edit changes (published plan); days before it are read only. */
  canEditFrom: string | null;
  canEnd: boolean;
  canExtend: boolean;
  endedOn: string | null;
  days: BuilderDay[];
};

const toExercise = (e: z.infer<typeof exerciseOut>): BuilderExercise => ({
  row: e.row ?? null,
  exercise: e.exercise,
  name: e.exercise_name,
  bodyPart: e.body_part,
  tracking: e.tracking ? (TRACKING[e.tracking] ?? null) : null,
  sets: e.sets,
  reps: e.reps,
  weight: e.weight,
  duration: e.duration,
  note: e.note,
});

export function mapBuilderPlan(input: unknown): BuilderPlan {
  const p = planOut.parse(input);
  return {
    id: p.id,
    patient: p.patient,
    name: p.plan_name,
    status: p.status === "Draft" ? "Draft" : "Published",
    startDate: p.start_date,
    endDate: p.end_date,
    weeks: p.weeks,
    modified: p.modified,
    trainerName: p.trainer_name ?? null,
    editedBy: p.edited_by ?? null,
    editedByAdmin: p.edited_by_admin ?? false,
    canEditFrom: p.can_edit_from ?? null,
    canEnd: p.can_end ?? false,
    canExtend: p.can_extend ?? false,
    endedOn: p.ended_on ?? null,
    days: p.plan_weeks.flatMap((w) =>
      w.days.map((d) => ({
        week: w.week,
        day: d.day,
        date: d.date,
        weekday: d.weekday,
        rest: d.rest,
        focus: d.focus,
        exercises: d.exercises.map(toExercise),
      })),
    ),
  };
}
/** An edit answers `{changed, plan}`. */
export const mapEdited = (input: unknown) => {
  const r = z.object({ changed: z.boolean(), plan: z.unknown() }).parse(input);
  return { changed: r.changed, plan: mapBuilderPlan(r.plan) };
};

const defaultsOut = z.object({
  start_date: z.string(),
  weeks: int,
  trainer: z.string().nullable(),
  trainer_name: z.string().nullable(),
});
export type PlanDefaults = {
  startDate: string;
  weeks: number;
  trainerName: string | null;
};
export const mapDefaults = (input: unknown): PlanDefaults => {
  const d = defaultsOut.parse(input);
  return {
    startDate: d.start_date,
    weeks: d.weeks,
    trainerName: d.trainer_name,
  };
};

/** A day as the save, copy and template calls hold it (no names, no dates). */
const dayIn = z.object({
  week: int,
  day: int,
  rest: z.boolean().optional(),
  focus: z.string().nullable().optional(),
  exercises: z
    .array(
      z.object({
        row: z.string().nullable().optional(),
        exercise: z.string(),
        sets: z.number().nullable().optional(),
        reps: z.number().nullable().optional(),
        weight: z.number().nullable().optional(),
        duration: z.number().nullable().optional(),
        note: z.string().nullable().optional(),
      }),
    )
    .optional(),
});
export type DayOut = {
  week: number;
  day: number;
  rest: boolean;
  focus: string | null;
  exercises: {
    row: string | null;
    exercise: string;
    sets: number | null;
    reps: number | null;
    weight: number | null;
    duration: number | null;
    note: string | null;
  }[];
};
const toDayOut = (d: z.infer<typeof dayIn>): DayOut => ({
  week: d.week,
  day: d.day,
  rest: d.rest ?? false,
  focus: d.focus ?? null,
  exercises: (d.exercises ?? []).map((e) => ({
    row: e.row ?? null,
    exercise: e.exercise,
    sets: e.sets ?? null,
    reps: e.reps ?? null,
    weight: e.weight ?? null,
    duration: e.duration ?? null,
    note: e.note ?? null,
  })),
});
export const mapCopied = (input: unknown): DayOut[] =>
  z
    .object({ days: z.array(dayIn) })
    .parse(input)
    .days.map(toDayOut);
export type PlanTemplate = {
  found: boolean;
  name: string | null;
  weeks: number | null;
  days: DayOut[];
  /** Exercises in it that are no longer active: replace them before saving. */
  inactive: string[];
};
export const mapTemplate = (input: unknown): PlanTemplate => {
  const t = z
    .object({
      found: z.boolean(),
      plan_name: z.string().nullable(),
      weeks: z.number().nullable(),
      days: z.array(dayIn),
      inactive: z.array(z.string()),
    })
    .parse(input);
  return {
    found: t.found,
    name: t.plan_name,
    weeks: t.weeks,
    days: t.days.map(toDayOut),
    inactive: t.inactive,
  };
};

/* ---------- what the portal sends ---------- */
const daySchema = z.object({
  week: int.min(1).max(12),
  day: int.min(1).max(7),
  rest: z.boolean().optional(),
  focus: z.string().min(1).max(140).nullable().optional(),
  exercises: z
    .array(
      z
        .object({
          row: z.string().min(1).max(140).nullable().optional(),
          exercise: z.string().min(1).max(140),
          sets: int.nullable().optional(),
          reps: int.nullable().optional(),
          weight: z.number().nullable().optional(),
          duration: int.nullable().optional(),
          note: z.string().max(1000).nullable().optional(),
        })
        .strict(),
    )
    .max(50)
    .optional(),
});
const modified = z.string().min(1).max(40);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const saveInput = z.object({
  patient: z.string().min(1).max(140),
  plan: z.string().min(1).max(140).nullable().optional(),
  modified: modified.nullable().optional(),
  planName: z.string().max(200),
  startDate: date,
  weeks: int.min(1).max(12),
  days: z.array(daySchema).max(84),
});
export const publishInput = z.object({
  plan: z.string().min(1).max(140),
  modified,
});
export const editInput = z.object({
  plan: z.string().min(1).max(140),
  modified,
  planName: z.string().max(200),
  days: z.array(daySchema).max(84),
});
export const copyInput = z.object({
  weeks: int.min(1).max(12),
  days: z.array(daySchema).max(84),
  copy: z.object({
    kind: z.enum(["day", "week"]),
    fromWeek: int.min(1).max(12),
    fromDay: int.min(1).max(7).nullable().optional(),
    allWeeks: z.boolean().optional(),
    toDays: z
      .array(z.object({ week: int.min(1).max(12), day: int.min(1).max(7) }))
      .max(84)
      .optional(),
    toWeeks: z.array(int.min(1).max(12)).max(12).optional(),
    increaseReps: int.min(0).max(200).optional(),
    increaseWeight: z.number().min(0).max(300).optional(),
  }),
});
export const templateQuery = z.object({
  patient: z.string().min(1).max(140),
  source: z.string().min(1).max(140).default("last"),
});

/* ---------- dates ---------- */
export const planEndDate = (start: string, weeks: number) =>
  addDays(start, weeks * 7 - 1);
export const dateOfDay = (start: string, week: number, day: number) =>
  addDays(start, (week - 1) * 7 + (day - 1));
const SHORT_MONTHS = [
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
export const shortDay = (iso: string) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${SHORT_MONTHS[m - 1]}`;
};
/** "6 – 12 Oct", or "29 Sep – 5 Oct" across a month. */
export const weekCaption = (start: string, week: number) => {
  const a = dateOfDay(start, week, 1);
  const b = dateOfDay(start, week, 7);
  return a.slice(5, 7) === b.slice(5, 7)
    ? `${Number(a.slice(8))} – ${shortDay(b)}`
    : `${shortDay(a)} – ${shortDay(b)}`;
};

/* ---------- the editor's own state: what is typed, as typed ---------- */
export type RowState = {
  key: string;
  row: string | null;
  exercise: string;
  name: string;
  bodyPart: string | null;
  tracking: Tracking | null;
  sets: string;
  reps: string;
  weight: string;
  hours: string;
  minutes: string;
  note: string;
};
export type DayState = { rest: boolean; focus: string; rows: RowState[] };
export type PlanState = {
  planName: string;
  startDate: string;
  weeks: number;
  days: Record<string, DayState>;
};
export const dayKey = (week: number, day: number) => `${week}-${day}`;
export const blankDay = (): DayState => ({ rest: false, focus: "", rows: [] });

let counter = 0;
export const newKey = () =>
  `r${Date.now().toString(36)}${(counter++).toString(36)}`;

const text = (n: number | null) => (n === null ? "" : String(n));
export function rowFrom(e: {
  row: string | null;
  exercise: string;
  name: string;
  bodyPart: string | null;
  tracking: Tracking | null;
  sets: number | null;
  reps: number | null;
  weight: number | null;
  duration: number | null;
  note: string | null;
}): RowState {
  return {
    key: newKey(),
    row: e.row,
    exercise: e.exercise,
    name: e.name,
    bodyPart: e.bodyPart,
    tracking: e.tracking,
    sets: text(e.sets),
    reps: text(e.reps),
    weight: text(e.weight),
    hours:
      e.duration && e.duration >= 60 ? String(Math.floor(e.duration / 60)) : "",
    minutes: e.duration === null ? "" : String(e.duration % 60),
    note: e.note ?? "",
  };
}
export const stateFromPlan = (p: BuilderPlan): PlanState => ({
  planName: p.name,
  startDate: p.startDate,
  weeks: p.weeks,
  days: Object.fromEntries(
    p.days.map((d) => [
      dayKey(d.week, d.day),
      { rest: d.rest, focus: d.focus ?? "", rows: d.exercises.map(rowFrom) },
    ]),
  ),
});
/** A template or a copy has no names: they come from the library. */
export function stateDaysFrom(
  days: DayOut[],
  library: ReadonlyMap<
    string,
    { name: string; bodyPart: string | null; tracking: Tracking | null }
  >,
): Record<string, DayState> {
  return Object.fromEntries(
    days.map((d) => [
      dayKey(d.week, d.day),
      {
        rest: d.rest,
        focus: d.focus ?? "",
        rows: d.exercises.map((e) => {
          const lib = library.get(e.exercise);
          return rowFrom({
            ...e,
            name: lib?.name ?? e.exercise,
            bodyPart: lib?.bodyPart ?? null,
            tracking: lib?.tracking ?? null,
          });
        }),
      },
    ]),
  );
}

export const durationMinutes = (r: Pick<RowState, "hours" | "minutes">) =>
  Number(r.hours || "0") * 60 + Number(r.minutes || "0");
/** "12,5" is 12.5. */
export const normaliseNumber = (v: string) => v.trim().replace(",", ".");

export type RowErrors = Partial<
  Record<"sets" | "reps" | "weight" | "duration" | "note", true>
>;
/** The targets the tracking uses; `strict` is publish (mandatory), otherwise a draft may leave them empty. */
export function checkRow(r: RowState, strict: boolean): RowErrors {
  const e: RowErrors = {};
  const t = r.tracking;
  const sets = r.sets.trim();
  const reps = r.reps.trim();
  const weight = normaliseNumber(r.weight);
  if (t === "SETS_REPS" || t === "SETS_REPS_WEIGHT") {
    if (
      sets === ""
        ? strict
        : !/^\d{1,2}$/.test(sets) ||
          Number(sets) < 1 ||
          Number(sets) > MAX_SETS_PLANNED
    )
      e.sets = true;
  }
  if (usesReps(t)) {
    if (
      reps === ""
        ? strict
        : !/^\d{1,3}$/.test(reps) || Number(reps) < 1 || Number(reps) > MAX_REPS
    )
      e.reps = true;
  }
  if (
    usesWeight(t) &&
    weight !== "" &&
    (!/^\d{1,3}(\.\d)?$/.test(weight) || Number(weight) > MAX_WEIGHT)
  )
    e.weight = true;
  if (usesDuration(t)) {
    const empty = r.hours.trim() === "" && r.minutes.trim() === "";
    const ok =
      /^\d{0,2}$/.test(r.hours.trim()) &&
      /^\d{0,2}$/.test(r.minutes.trim()) &&
      Number(r.minutes || "0") <= 59 &&
      durationMinutes(r) >= 1 &&
      durationMinutes(r) <= MAX_DURATION_MINUTES;
    if (empty ? strict : !ok) e.duration = true;
  }
  if (r.note.trim().length > MAX_NOTE) e.note = true;
  return e;
}

export type Problem = {
  week: number;
  day: number;
  /** 0-based row, or null for the day itself. */
  row: number | null;
  code: "FOCUS" | "NO_EXERCISES" | "ROW";
};
/** Everything publish refuses in the days, in plan order. */
export function planProblems(state: PlanState, strict = true): Problem[] {
  const out: Problem[] = [];
  for (let w = 1; w <= state.weeks; w++)
    for (let d = 1; d <= 7; d++) {
      const day = state.days[dayKey(w, d)] ?? blankDay();
      if (day.rest) continue;
      if (!day.focus) out.push({ week: w, day: d, row: null, code: "FOCUS" });
      if (!day.rows.length)
        out.push({ week: w, day: d, row: null, code: "NO_EXERCISES" });
      day.rows.forEach((r, i) => {
        if (Object.keys(checkRow(r, strict)).length)
          out.push({ week: w, day: d, row: i, code: "ROW" });
      });
    }
  return out;
}

const num = (v: string) => {
  const n = normaliseNumber(v);
  return n === "" ? null : Number(n);
};
/** The days as the save and edit calls take them. Only the values the tracking uses are sent. */
export function daysBody(
  state: PlanState,
  opts: { fromDate?: string | null } = {},
) {
  const out: z.infer<typeof daySchema>[] = [];
  for (let w = 1; w <= state.weeks; w++)
    for (let d = 1; d <= 7; d++) {
      if (opts.fromDate && dateOfDay(state.startDate, w, d) < opts.fromDate)
        continue;
      const day = state.days[dayKey(w, d)] ?? blankDay();
      out.push({
        week: w,
        day: d,
        rest: day.rest,
        focus: day.rest || !day.focus ? null : day.focus,
        exercises: day.rest
          ? []
          : day.rows.map((r) => ({
              ...(r.row ? { row: r.row } : {}),
              exercise: r.exercise,
              ...(r.tracking === "SETS_REPS" ||
              r.tracking === "SETS_REPS_WEIGHT"
                ? { sets: num(r.sets) }
                : {}),
              ...(usesReps(r.tracking) ? { reps: num(r.reps) } : {}),
              ...(usesWeight(r.tracking) ? { weight: num(r.weight) } : {}),
              ...(usesDuration(r.tracking)
                ? {
                    duration:
                      r.hours.trim() === "" && r.minutes.trim() === ""
                        ? null
                        : durationMinutes(r),
                  }
                : {}),
              note: r.note.trim() === "" ? null : r.note.trim(),
            })),
      });
    }
  return out;
}
