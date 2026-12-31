import { z } from "zod";

export const EXERCISE_TYPES = [
  "Cardio",
  "Strength",
  "Core",
  "Mobility",
] as const;
export const EXERCISE_TRACKINGS = [
  "Sets × reps + weight",
  "Sets × reps",
  "Reps only",
  "Duration",
] as const;
export type ExerciseType = (typeof EXERCISE_TYPES)[number];
export type ExerciseTracking = (typeof EXERCISE_TRACKINGS)[number];

const base = { id: z.string(), modified: z.string(), updated: z.string() };
const exercise = z.object({
  ...base,
  exercise: z.string(),
  body_part: z.string().nullable(),
  type: z.string().nullable(),
  tracking: z.string().nullable(),
  default_sets: z.number().nullable(),
  default_reps: z.number().nullable(),
  default_weight: z.number().nullable(),
  default_duration: z.number().nullable(),
  equipment: z.string().nullable(),
  description: z.string().nullable(),
  video_url: z.string().nullable(),
  shown_to_patients: z.boolean(),
  active: z.boolean(),
  added_by: z.string(),
  images: z.array(z.object({ url: z.string() })).optional(),
});
const options = z.object({
  body_parts: z.array(z.string()),
});
const bodyPart = z.object({
  ...base,
  body_part: z.string(),
  active: z.boolean().optional(),
  in_use: z.boolean(),
  used_by_active: z.boolean(),
  used_by_active_count: z.number().int().nonnegative().optional(),
});
const focus = z.object({
  ...base,
  focus: z.string(),
  order: z.number(),
  active: z.boolean().optional(),
});

export type ExerciseRow = {
  id: string;
  modified: string;
  updated: string;
  name: string;
  bodyPart: string | null;
  type: string | null;
  tracking: string | null;
  sets: number | null;
  reps: number | null;
  weight: number | null;
  /** Minutes. */
  duration: number | null;
  equipment: string | null;
  description: string | null;
  video: string | null;
  shown: boolean;
  active: boolean;
  addedBy: string;
  /** The first image's signed link (it expires: read it again, never store it). */
  image?: string | null;
};
export type ExerciseOptions = { bodyParts: string[] };
export type BodyPartRow = {
  id: string;
  modified: string;
  updated: string;
  name: string;
  active: boolean;
  inUse: boolean;
  usedByActive: boolean;
  /** How many active exercises use it (guide v4); undefined from an older server. */
  usedByActiveCount?: number;
};
export type FocusRow = {
  id: string;
  modified: string;
  updated: string;
  name: string;
  order: number;
  active: boolean;
};

const mapExercise = (e: z.infer<typeof exercise>): ExerciseRow => ({
  id: e.id,
  modified: e.modified,
  updated: e.updated,
  name: e.exercise,
  bodyPart: e.body_part,
  type: e.type,
  tracking: e.tracking,
  sets: e.default_sets,
  reps: e.default_reps,
  weight: e.default_weight,
  duration: e.default_duration,
  equipment: e.equipment,
  description: e.description,
  video: e.video_url,
  shown: e.shown_to_patients,
  active: e.active,
  addedBy: e.added_by,
  image: e.images?.[0]?.url ?? null,
});
const mapPart = (b: z.infer<typeof bodyPart>): BodyPartRow => ({
  id: b.id,
  modified: b.modified,
  updated: b.updated,
  name: b.body_part,
  // A save's answer has no status; the list does.
  active: b.active ?? true,
  inUse: b.in_use,
  usedByActive: b.used_by_active,
  usedByActiveCount: b.used_by_active_count,
});
const mapFocus = (f: z.infer<typeof focus>): FocusRow => ({
  id: f.id,
  modified: f.modified,
  updated: f.updated,
  name: f.focus,
  order: f.order,
  active: f.active ?? true,
});

export const mapExercises = (data: unknown) =>
  z
    .object({ exercises: z.array(exercise) })
    .parse(data)
    .exercises.map(mapExercise);
export const mapExercise1 = (data: unknown) =>
  mapExercise(exercise.parse(data));
export const mapExerciseOptions = (data: unknown): ExerciseOptions => ({
  bodyParts: options.parse(data).body_parts,
});
export const mapBodyParts = (data: unknown) =>
  z
    .object({ body_parts: z.array(bodyPart) })
    .parse(data)
    .body_parts.map(mapPart);
export const mapBodyPart1 = (data: unknown) => mapPart(bodyPart.parse(data));
export const mapFocuses = (data: unknown) =>
  z
    .object({ workout_focuses: z.array(focus) })
    .parse(data)
    .workout_focuses.map(mapFocus);
export const mapFocus1 = (data: unknown) => mapFocus(focus.parse(data));

const target = z.number().nullable();
export const exerciseInput = z.object({
  id: z.string().min(1).max(140).nullish(),
  modified: z.string().max(60).nullish(),
  name: z.string().trim().max(140),
  bodyPart: z.string().max(140),
  type: z.enum(EXERCISE_TYPES),
  tracking: z.enum(EXERCISE_TRACKINGS),
  sets: target,
  reps: target,
  weight: target,
  duration: target,
  equipment: z.string().max(1000).nullable(),
  description: z.string().max(1000).nullable(),
  video: z.string().max(1000).nullable(),
  /** Left out on an add unless the user touched it: the ERP defaults by type. */
  shown: z.boolean().nullable(),
  active: z.boolean(),
});
export const toExerciseBody = (i: z.infer<typeof exerciseInput>) => ({
  ...(i.id ? { id: i.id, modified: i.modified ?? null } : {}),
  exercise: i.name,
  body_part: i.bodyPart,
  type: i.type,
  tracking: i.tracking,
  default_sets: i.sets,
  default_reps: i.reps,
  default_weight: i.weight,
  default_duration: i.duration,
  equipment: i.equipment || null,
  description: i.description || null,
  video_url: i.video || null,
  shown_to_patients: i.shown,
  active: i.active,
});

const stamp = {
  id: z.string().min(1).max(140).nullish(),
  modified: z.string().max(60).nullish(),
};
export const bodyPartInput = z.object({
  ...stamp,
  name: z.string().trim().max(140),
  active: z.boolean(),
});
export const toBodyPartBody = (i: z.infer<typeof bodyPartInput>) => ({
  ...(i.id ? { id: i.id, modified: i.modified ?? null } : {}),
  body_part: i.name,
  active: i.active,
});
export const focusInput = z.object({
  ...stamp,
  name: z.string().trim().max(140),
  order: z.number().int().min(0).max(9999),
  active: z.boolean(),
});
export const toFocusBody = (i: z.infer<typeof focusInput>) => ({
  ...(i.id ? { id: i.id, modified: i.modified ?? null } : {}),
  focus: i.name,
  order: i.order,
  active: i.active,
});

export const activitySettings = z.object({
  default_plan_weeks: z.number(),
  ending_soon_days: z.number(),
  backdated_days: z.number(),
  personal_plan: z.boolean(),
  inactivity_days: z.number(),
  undo_window: z.string(),
  modified: z.string().nullable(),
});
export type ActivitySettings = {
  planWeeks: number;
  endingSoonDays: number;
  backdatedDays: number;
  personalPlan: boolean;
  inactivityDays: number;
  undoWindow: string;
  modified: string | null;
};
export const mapSettings = (data: unknown): ActivitySettings => {
  const s = activitySettings.parse(data);
  return {
    planWeeks: s.default_plan_weeks,
    endingSoonDays: s.ending_soon_days,
    backdatedDays: s.backdated_days,
    personalPlan: s.personal_plan,
    inactivityDays: s.inactivity_days,
    undoWindow: s.undo_window,
    modified: s.modified,
  };
};
export const settingsInput = z.object({
  planWeeks: z.number().int(),
  endingSoonDays: z.number().int(),
  backdatedDays: z.number().int(),
  personalPlan: z.boolean(),
  inactivityDays: z.number().int(),
  modified: z.string().max(60).nullable(),
});
export const toSettingsBody = (i: z.infer<typeof settingsInput>) => ({
  default_plan_weeks: i.planWeeks,
  ending_soon_days: i.endingSoonDays,
  backdated_days: i.backdatedDays,
  personal_plan: i.personalPlan,
  inactivity_days: i.inactivityDays,
  modified: i.modified,
});
