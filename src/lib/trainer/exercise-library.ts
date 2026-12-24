import { z } from "zod";
import type { ExerciseRow } from "@/lib/masters/activity";
import {
  checkRow,
  normaliseNumber,
  type RowErrors,
  type RowState,
} from "@/lib/trainer/plan-builder";
import { TRACKING } from "@/lib/trainer/marking";
import type { PlainUiLabelKey, UiLabelKey } from "@/types";

/** The ERP's limits for a new exercise (`exercise_options`: name 60 characters). */
export const MAX_EXERCISE_NAME = 60;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "gif", "webp"] as const;
export const IMAGE_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
};

/** The tracking's own name, from our labels. */
export const TRACKING_NAME: Record<string, PlainUiLabelKey> = {
  "Sets × reps + weight": "TRAINER_TRACKING_SETS_REPS_WEIGHT",
  "Sets × reps": "TRAINER_TRACKING_SETS_REPS",
  "Reps only": "TRAINER_TRACKING_REPS_ONLY",
  Duration: "TRAINER_TRACKING_DURATION",
};
export const TYPE_NAME: Record<string, PlainUiLabelKey> = {
  Cardio: "ADMIN_EXERCISE_TYPE_CARDIO",
  Strength: "ADMIN_EXERCISE_TYPE_STRENGTH",
  Core: "ADMIN_EXERCISE_TYPE_CORE",
  Mobility: "ADMIN_EXERCISE_TYPE_MOBILITY",
};

/** "3 sets × 12 reps", "3 sets × 12 reps · 5 kg", "15 reps", "30 min": the label and its values, or null when no target is set. */
export function targetParts(
  e: Pick<ExerciseRow, "tracking" | "sets" | "reps" | "weight" | "duration">,
): { key: UiLabelKey; values: Record<string, number> } | null {
  const t = e.tracking ? TRACKING[e.tracking] : null;
  if ((t === "SETS_REPS" || t === "SETS_REPS_WEIGHT") && e.sets && e.reps)
    return e.weight && t === "SETS_REPS_WEIGHT"
      ? {
          key: "TRAINER_TARGET_SETS_REPS_WEIGHT",
          values: { sets: e.sets, reps: e.reps, weight: e.weight },
        }
      : {
          key: "TRAINER_TARGET_SETS_REPS",
          values: { sets: e.sets, reps: e.reps },
        };
  if (t === "REPS_ONLY" && e.reps)
    return { key: "TRAINER_TARGET_REPS", values: { reps: e.reps } };
  if (t === "DURATION" && e.duration)
    return { key: "TRAINER_TARGET_DURATION", values: { minutes: e.duration } };
  return null;
}

/** A demo link opens only when it is http or https; any other text stays plain text. */
export function safeLink(value: string | null): string | null {
  if (!value) return null;
  try {
    const u = new URL(value.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch {
    return null;
  }
}

export type NewExerciseDraft = {
  name: string;
  bodyPart: string;
  type: string;
  tracking: string;
  sets: string;
  reps: string;
  weight: string;
  hours: string;
  minutes: string;
  /** The ERP's upload ticket for the chosen image. */
  ticket: string;
};
export type NewExerciseErrors = Partial<
  Record<
    | "name"
    | "bodyPart"
    | "type"
    | "tracking"
    | "image"
    | "sets"
    | "reps"
    | "weight"
    | "duration",
    "required" | "length" | "invalid" | "duplicate"
  >
>;

/** The same limits as the ERP (sets 1 to 10, reps 1 to 200, weight 0 to 300 kg, duration up to 5 hours), checked before anything is sent. */
export function checkNewExercise(
  d: NewExerciseDraft,
  existingNames: string[],
): NewExerciseErrors {
  const e: NewExerciseErrors = {};
  const name = d.name.trim().replace(/\s+/g, " ");
  if (!name) e.name = "required";
  else if (name.length > MAX_EXERCISE_NAME) e.name = "length";
  else if (/[<>]/.test(name)) e.name = "invalid";
  else if (
    existingNames.some((n) => n.trim().toLowerCase() === name.toLowerCase())
  )
    e.name = "duplicate";
  if (!d.bodyPart) e.bodyPart = "required";
  if (!d.type) e.type = "required";
  if (!d.tracking) e.tracking = "required";
  if (!d.ticket) e.image = "required";
  const tracking = d.tracking ? (TRACKING[d.tracking] ?? null) : null;
  if (tracking) {
    const row = {
      tracking,
      sets: d.sets,
      reps: d.reps,
      weight: d.weight,
      hours: d.hours,
      minutes: d.minutes,
      note: "",
    } as RowState;
    const bad: RowErrors = checkRow(row, false);
    for (const k of ["sets", "reps", "weight", "duration"] as const)
      if (bad[k]) e[k] = "invalid";
  }
  return e;
}

/** What the route sends: only the target the tracking uses. */
export const newExerciseInput = z.object({
  name: z.string().trim().min(1).max(140),
  bodyPart: z.string().trim().min(1).max(140),
  type: z.enum(["Cardio", "Strength", "Core", "Mobility"]),
  tracking: z.enum([
    "Sets × reps + weight",
    "Sets × reps",
    "Reps only",
    "Duration",
  ]),
  sets: z.number().int().min(0).max(1000).nullable().optional(),
  reps: z.number().int().min(0).max(100000).nullable().optional(),
  weight: z.number().min(0).max(100000).nullable().optional(),
  duration: z.number().int().min(0).max(100000).nullable().optional(),
  tickets: z.array(z.string().min(1).max(2000)).min(1).max(10),
});

export function newExerciseBody(d: NewExerciseDraft) {
  const t = TRACKING[d.tracking];
  const USED: Record<string, string[]> = {
    SETS_REPS_WEIGHT: ["sets", "reps", "weight"],
    SETS_REPS: ["sets", "reps"],
    REPS_ONLY: ["reps"],
    DURATION: ["duration"],
  };
  const uses = (k: string) => (USED[t] ?? []).includes(k);
  const num = (v: string) =>
    v.trim() === "" ? null : Number(normaliseNumber(v));
  return {
    name: d.name.trim().replace(/\s+/g, " "),
    bodyPart: d.bodyPart,
    type: d.type,
    tracking: d.tracking,
    sets: uses("sets") ? num(d.sets) : null,
    reps: uses("reps") ? num(d.reps) : null,
    weight: uses("weight") ? num(d.weight) : null,
    duration: uses("duration")
      ? d.hours.trim() === "" && d.minutes.trim() === ""
        ? null
        : Number(d.hours || 0) * 60 + Number(d.minutes || 0)
      : null,
    tickets: [d.ticket],
  };
}
