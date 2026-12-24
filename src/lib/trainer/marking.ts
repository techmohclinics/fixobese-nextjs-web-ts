import { z } from "zod";
import type { Tracking } from "@/lib/trainer/marking-rules";

export const TRACKING: Record<string, Tracking> = {
  "Sets × reps + weight": "SETS_REPS_WEIGHT",
  "Sets × reps": "SETS_REPS",
  "Reps only": "REPS_ONLY",
  Duration: "DURATION",
};

const int = z.number().int();
const loggedSet = z.object({
  set: int,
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
  sets_done: int,
  sets_total: int,
  sets: z.array(loggedSet),
});
const dayExercise = z.object({
  slot: z.string(),
  source: z.string(),
  exercise: z.string(),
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
  can_mark: z.boolean(),
  can_undo: z.boolean(),
  marking: marking.nullable(),
});
const day = z.object({
  date: z.string(),
  can_mark: z.boolean(),
  plan_name: z.string().nullable(),
  rest_day: z.boolean(),
  focus: z.string().nullable(),
  trainer_exercises: z.array(dayExercise),
  personal_exercises: z.array(dayExercise),
});

export type MarkedSet = {
  set: number;
  done: boolean;
  extra: boolean;
  reps: number | null;
  weight: number | null;
  /** Minutes. */
  duration: number | null;
};
export type MarkRow = {
  slot: string;
  exercise: string;
  name: string;
  bodyPart: string | null;
  personal: boolean;
  tracking: Tracking | null;
  sets: number | null;
  reps: number | null;
  weight: number | null;
  /** Minutes. */
  duration: number | null;
  note: string | null;
  status: "DONE" | "NOT_DONE" | "PENDING";
  scheduled: boolean;
  canMark: boolean;
  canUndo: boolean;
  marking: {
    log: string;
    markedAt: string;
    markedBy: "Trainer" | "Patient";
    markedByName: string | null;
    tickedAtGym: boolean;
    setsDone: number;
    setsTotal: number;
    sets: MarkedSet[];
  } | null;
};
export type MarkingDay = {
  date: string;
  canMark: boolean;
  planName: string | null;
  restDay: boolean;
  focus: string | null;
  trainer: MarkRow[];
  personal: MarkRow[];
};

const toRow = (e: z.infer<typeof dayExercise>): MarkRow => ({
  slot: e.slot,
  exercise: e.exercise,
  name: e.exercise_name,
  bodyPart: e.body_part,
  personal: e.source === "Personal",
  tracking: e.tracking ? (TRACKING[e.tracking] ?? null) : null,
  sets: e.sets ?? null,
  reps: e.reps ?? null,
  weight: e.weight ?? null,
  duration: e.duration ?? null,
  note: e.note,
  status:
    e.status === "Done"
      ? "DONE"
      : e.status === "Not done"
        ? "NOT_DONE"
        : "PENDING",
  scheduled: e.scheduled,
  canMark: e.can_mark,
  canUndo: e.can_undo,
  marking: e.marking && {
    log: e.marking.log,
    markedAt: e.marking.marked_at,
    markedBy: e.marking.marked_by === "Patient" ? "Patient" : "Trainer",
    markedByName: e.marking.marked_by_name,
    tickedAtGym: e.marking.ticked_at_gym,
    setsDone: e.marking.sets_done,
    setsTotal: e.marking.sets_total,
    sets: e.marking.sets.map((s) => ({
      set: s.set,
      done: s.done,
      extra: s.extra,
      reps: s.reps ?? null,
      weight: s.weight ?? null,
      duration: s.duration ?? null,
    })),
  },
});

/** `portal.exercise_logs.exercise_day`: the day the way the marking screen needs it (slots, tracking, can_mark, can_undo). */
export function mapMarkingDay(input: unknown): MarkingDay {
  const d = day.parse(input);
  return {
    date: d.date,
    canMark: d.can_mark,
    planName: d.plan_name,
    restDay: d.rest_day,
    focus: d.focus,
    trainer: d.trainer_exercises.map(toRow),
    personal: d.personal_exercises.map(toRow),
  };
}
export const mapMarkedRow = (input: unknown): MarkRow =>
  toRow(dayExercise.parse(input));

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const dayQuery = z.object({
  patient: z.string().min(1).max(140),
  date,
});
export const markInput = z.object({
  patient: z.string().min(1).max(140),
  date,
  slot: z.string().min(1).max(180),
  exercise: z.string().min(1).max(140),
  asPlanned: z.boolean().optional(),
  sets: z
    .array(
      z
        .object({
          done: z.boolean(),
          reps: z.number().int().nullable().optional(),
          weight: z.number().nullable().optional(),
          duration: z.number().int().nullable().optional(),
        })
        .strict(),
    )
    .max(10)
    .optional(),
});
export const undoInput = z.object({ log: z.string().min(1).max(140) });
