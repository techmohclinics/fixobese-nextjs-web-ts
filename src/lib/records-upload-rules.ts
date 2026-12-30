/** Limits of a clinic upload, shared by the dialog (browser) and the routes (server). No server imports here. */
export const UPLOAD_CATEGORIES = ["Prescriptions", "Reports", "Bills"] as const;
export type UploadCategory = (typeof UPLOAD_CATEGORIES)[number];
export const NAME_MAX = 60;
export const NOTE_MAX = 300;
export const FILE_NAME_MAX = 140;
