/** Rules for ending and extending a trainer plan (ADM-086). No server imports: the dialogs use it. */
export const END_REASONS = [
  "Patient stopped training",
  "Replaced by new plan",
  "Medical advice",
  "Other",
] as const;
export type EndReason = (typeof END_REASONS)[number];
/** The task proposes 200 characters for the "Other" text (open question 44). */
export const END_NOTE_MAX = 200;
export const EXTEND_MIN = 1;
export const EXTEND_MAX = 4;
export const isWeeks = (n: number) =>
  Number.isInteger(n) && n >= EXTEND_MIN && n <= EXTEND_MAX;
