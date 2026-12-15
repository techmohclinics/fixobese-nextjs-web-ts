import type { PlainUiLabelKey } from "@/types";

/** Gender as the ERP spells it (`portal.patient.create`). */
export const GENDERS = ["Male", "Female"] as const;
export type Gender = (typeof GENDERS)[number];

/** The "Patient details" section of Add patient (ADM-011). */
export type NewPatientDetails = {
  firstName: string;
  middleName: string;
  lastName: string;
  /** ISO `YYYY-MM-DD`, empty = not chosen. */
  dateOfBirth: string;
  gender: Gender | "";
  /** The 10 digits, without +91. */
  mobile: string;
  email: string;
  clinic: string;
};

export const EMPTY_NEW_PATIENT: NewPatientDetails = {
  firstName: "",
  middleName: "",
  lastName: "",
  dateOfBirth: "",
  gender: "",
  mobile: "",
  email: "",
  clinic: "",
};

export type NewPatientField = keyof NewPatientDetails;
export type FieldErrors = Partial<Record<NewPatientField, PlainUiLabelKey>>;

const NAME_MAX = 50;
const NAME = /^[\p{L}][\p{L} '’-]*$/u;
const MOBILE = /^[6-9]\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MINIMUM_AGE = 18;

/** Letters, spaces, hyphen and apostrophe, 1 to 50 characters. */
export function nameError(value: string, required: boolean) {
  const text = value.trim();
  if (!text)
    return required ? ("ADMIN_NEW_PATIENT_REQUIRED_ERROR" as const) : null;
  return text.length > NAME_MAX || !NAME.test(text)
    ? ("ADMIN_NEW_PATIENT_NAME_ERROR" as const)
    : null;
}

/** Empty, in the future, or under 18 on `today` (both `YYYY-MM-DD`). */
export function dobError(dob: string, today: string) {
  if (!dob) return "ADMIN_NEW_PATIENT_REQUIRED_ERROR" as const;
  if (dob > today) return "ADMIN_NEW_PATIENT_DOB_FUTURE_ERROR" as const;
  const [y, m, d] = today.split("-").map(Number);
  const latestAllowed = `${String(y - MINIMUM_AGE).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  return dob > latestAllowed
    ? ("ADMIN_NEW_PATIENT_DOB_UNDER_18_ERROR" as const)
    : null;
}

export const mobileError = (value: string) =>
  MOBILE.test(value) ? null : ("ADMIN_NEW_PATIENT_MOBILE_ERROR" as const);

/** Optional: empty is fine. */
export const emailError = (value: string) =>
  !value.trim() || EMAIL.test(value.trim())
    ? null
    : ("ADMIN_NEW_PATIENT_EMAIL_ERROR" as const);

/** Every field's error (client check mirroring the server's; the server stays the authority). */
export function validateDetails(
  draft: NewPatientDetails,
  today: string,
): FieldErrors {
  const required = "ADMIN_NEW_PATIENT_REQUIRED_ERROR" as const;
  const found: FieldErrors = {
    firstName: nameError(draft.firstName, true) ?? undefined,
    middleName: nameError(draft.middleName, false) ?? undefined,
    lastName: nameError(draft.lastName, true) ?? undefined,
    dateOfBirth: dobError(draft.dateOfBirth, today) ?? undefined,
    gender: draft.gender ? undefined : required,
    mobile: mobileError(draft.mobile) ?? undefined,
    email: emailError(draft.email) ?? undefined,
    clinic: draft.clinic ? undefined : required,
  };
  return Object.fromEntries(
    Object.entries(found).filter(([, key]) => key),
  ) as FieldErrors;
}

/** Local calendar date as `YYYY-MM-DD`. */
export function localToday(now: Date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
