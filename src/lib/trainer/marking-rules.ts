/**
 * Marking rules (TRN-027), pure functions only: no clock, no text. The ERP counts progress and
 * works out status on its own; these keep the screens that show the same numbers (the marking
 * screen's live summary, the set table's checks) in agreement with it.
 */

export type Tracking =
  "SETS_REPS_WEIGHT" | "SETS_REPS" | "REPS_ONLY" | "DURATION";

/** 12.5 rounds to 13 (half up), never to the even number. */
export const roundHalfUp = (n: number) => Math.floor(n + 0.5);

/** Done ÷ total trainer exercises. Personal exercises are never counted; no trainer exercise gives null. */
export function dayProgress(
  trainer: readonly { done: boolean; scheduled?: boolean }[],
): { done: number; total: number; percent: number | null } {
  const counted = trainer.filter((e) => e.scheduled !== false);
  const done = counted.filter((e) => e.done).length;
  return {
    done,
    total: counted.length,
    percent: counted.length ? roundHalfUp((done / counted.length) * 100) : null,
  };
}

/** 0 grey, 1 to 99 yellow, 100 blue. */
export const ringColour = (percent: number | null) =>
  percent === null || percent <= 0
    ? "grey"
    : percent >= 100
      ? "blue"
      : "yellow";

/** Done when marked; unmarked is Pending today (and later) and Not done on a past day. */
export const exerciseStatus = (date: string, today: string, done: boolean) =>
  done ? "DONE" : date < today ? "NOT_DONE" : "PENDING";

const dayNumber = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
};
export const addDays = (date: string, n: number) =>
  new Date((dayNumber(date) + n) * 86_400_000).toISOString().slice(0, 10);

/** The date can be marked: not after today, and at most `days` days back. */
export const isWithinBackdateWindow = (
  date: string,
  today: string,
  days: number,
) => date <= today && dayNumber(today) - dayNumber(date) <= days;

export type SetRow = {
  /** What the person typed, so a half-typed value is never rewritten under them. */
  reps: string;
  weight: string;
  /** Minutes in total. */
  hours: string;
  minutes: string;
  done: boolean;
  extra: boolean;
};
export type SetErrors = Partial<
  Record<"reps" | "weight" | "duration", "REPS" | "WEIGHT" | "DURATION">
>;

export const MAX_SETS = 10;
export const MAX_REPS = 200;
export const MAX_WEIGHT = 300;
export const MAX_MINUTES = 300;

export const usesWeight = (t: Tracking | null) => t === "SETS_REPS_WEIGHT";
export const usesReps = (t: Tracking | null) =>
  t === "SETS_REPS_WEIGHT" || t === "SETS_REPS" || t === "REPS_ONLY";
export const usesDuration = (t: Tracking | null) => t === "DURATION";
/** "+ Add set" is for the tracking types with sets. */
export const allowsExtraSets = (t: Tracking | null) =>
  t === "SETS_REPS_WEIGHT" || t === "SETS_REPS";

/** One field: whole reps 0 to 200; weight 0 to 300 with at most one decimal; minutes 0 to 59 in the minutes box. */
export const repsValid = (v: string) =>
  /^\d{1,3}$/.test(v.trim()) && Number(v) <= MAX_REPS;
export const weightValid = (v: string) =>
  /^\d{1,3}(\.\d)?$/.test(v.trim()) && Number(v) <= MAX_WEIGHT;
export const totalMinutes = (hours: string, minutes: string) =>
  Number(hours || "0") * 60 + Number(minutes || "0");
export const durationValid = (hours: string, minutes: string) =>
  /^\d{0,3}$/.test(hours.trim()) &&
  /^\d{0,2}$/.test(minutes.trim()) &&
  (hours.trim() !== "" || minutes.trim() !== "") &&
  Number(minutes || "0") <= 59 &&
  totalMinutes(hours, minutes) <= MAX_MINUTES;

/** Only the values the exercise's tracking uses are checked. Weight may be left empty (the ERP accepts it); a ticked set needs its reps or duration. */
export function checkSet(row: SetRow, tracking: Tracking | null): SetErrors {
  const errors: SetErrors = {};
  if (usesReps(tracking) && !repsValid(row.reps)) errors.reps = "REPS";
  if (
    usesWeight(tracking) &&
    row.weight.trim() !== "" &&
    !weightValid(row.weight)
  )
    errors.weight = "WEIGHT";
  if (usesDuration(tracking) && !durationValid(row.hours, row.minutes))
    errors.duration = "DURATION";
  return errors;
}

export const hasTick = (rows: readonly { done: boolean }[]) =>
  rows.some((r) => r.done);
