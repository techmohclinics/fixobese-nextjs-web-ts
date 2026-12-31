/** Limits of the record edits, shared by the dialogs (browser) and the routes (server). No server imports here. */
export const RENAME_MAX = 60;
export const REMOVE_REASONS = [
  "Duplicate",
  "Wrong patient",
  "Not readable",
  "Other",
] as const;
export type RemoveReason = (typeof REMOVE_REASONS)[number];
/** The ERP's limit on the free text of "Other" (the task proposed 140). */
export const REASON_TEXT_MAX = 300;
