import type { UiLabelKey } from "@/constants/uiLabels";

/** Gender as the ERP spells it (`portal.patient.create`). */
export const GENDERS = ["Male", "Female"] as const;
export type Gender = (typeof GENDERS)[number];

export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;
export const REPORT_PREFERENCES = ["App", "Email", "Print"] as const;

/** The details of Add patient: ADM-011 (patient details), ADM-012 (clinic-only, medical history). */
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
  // Clinic-only details (ADM-012); every one optional.
  bloodGroup: (typeof BLOOD_GROUPS)[number] | "";
  uid: string;
  reportPreference: (typeof REPORT_PREFERENCES)[number] | "";
  alternatePhone: string;
  referredBy: string;
  notes: string;
  // Medical History tab (ADM-012); every one optional.
  medication: string;
  medicalHistory: string;
  surgicalHistory: string;
  familyHistory: string;
  allergyHistory: string;
  occupation: string;
  activityLevel: string;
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
  bloodGroup: "",
  uid: "",
  reportPreference: "",
  alternatePhone: "",
  referredBy: "",
  notes: "",
  medication: "",
  medicalHistory: "",
  surgicalHistory: "",
  familyHistory: "",
  allergyHistory: "",
  occupation: "",
  activityLevel: "",
};

export type NewPatientField = keyof NewPatientDetails;
/** A label key and the values its text needs. */
export type FieldError = {
  key: UiLabelKey;
  params?: Record<string, string | number>;
};
export type FieldErrors = Partial<Record<NewPatientField, FieldError>>;

/** Limits of the ERP (`portal.patient.create`). */
export const LIMITS = {
  longText: 5000,
  shortText: 140,
  alternatePhone: 20,
} as const;

const NAME_MAX = 50;
const NAME = /^[\p{L}][\p{L} '’-]*$/u;
const MOBILE = /^[6-9]\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MINIMUM_AGE = 18;

/** Letters, spaces, hyphen and apostrophe, 1 to 50 characters. */
export function nameError(
  value: string,
  required: boolean,
  requiredKey:
    | "ADMIN_NEW_PATIENT_FIRST_NAME_REQUIRED"
    | "ADMIN_NEW_PATIENT_LAST_NAME_REQUIRED" = "ADMIN_NEW_PATIENT_FIRST_NAME_REQUIRED",
) {
  const text = value.trim();
  if (!text) return required ? requiredKey : null;
  return text.length > NAME_MAX || !NAME.test(text)
    ? ("ADMIN_NEW_PATIENT_NAME_ERROR" as const)
    : null;
}

/** Empty, in the future, or under 18 on `today` (both `YYYY-MM-DD`). */
export function dobError(dob: string, today: string) {
  if (!dob) return "ADMIN_NEW_PATIENT_DOB_REQUIRED" as const;
  if (dob > today) return "ADMIN_NEW_PATIENT_DOB_FUTURE_ERROR" as const;
  const [y, m, d] = today.split("-").map(Number);
  const latestAllowed = `${String(y - MINIMUM_AGE).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  return dob > latestAllowed
    ? ("ADMIN_NEW_PATIENT_DOB_UNDER_18_ERROR" as const)
    : null;
}

export const mobileError = (value: string) =>
  !value
    ? ("ADMIN_NEW_PATIENT_MOBILE_REQUIRED" as const)
    : MOBILE.test(value)
      ? null
      : ("ADMIN_NEW_PATIENT_MOBILE_ERROR" as const);

/** Optional: empty is fine. */
export const emailError = (value: string) =>
  !value.trim() || EMAIL.test(value.trim())
    ? null
    : ("ADMIN_NEW_PATIENT_EMAIL_ERROR" as const);

/**
 * Optional free text: at most `max` characters, and a "<" must be followed by a space
 * (the ERP refuses markup).
 */
export function textError(value: string, max: number): FieldError | null {
  if (value.length > max)
    return { key: "ADMIN_NEW_PATIENT_TEXT_TOO_LONG_ERROR", params: { max } };
  return /<(?!\s|$)/.test(value)
    ? { key: "ADMIN_NEW_PATIENT_TEXT_LT_ERROR" }
    : null;
}

/** Every field's error (client check mirroring the server's; the server stays the authority). */
export function validateDetails(
  draft: NewPatientDetails,
  today: string,
): FieldErrors {
  const wrap = (key: UiLabelKey | null) => (key ? { key } : undefined);
  const found: FieldErrors = {
    firstName: wrap(nameError(draft.firstName, true)),
    middleName: wrap(nameError(draft.middleName, false)),
    lastName: wrap(
      nameError(draft.lastName, true, "ADMIN_NEW_PATIENT_LAST_NAME_REQUIRED"),
    ),
    dateOfBirth: wrap(dobError(draft.dateOfBirth, today)),
    gender: draft.gender
      ? undefined
      : wrap("ADMIN_NEW_PATIENT_GENDER_REQUIRED"),
    mobile: wrap(mobileError(draft.mobile)),
    email: wrap(emailError(draft.email)),
    clinic: draft.clinic
      ? undefined
      : wrap("ADMIN_NEW_PATIENT_CLINIC_REQUIRED"),
    alternatePhone:
      draft.alternatePhone.length > LIMITS.alternatePhone
        ? {
            key: "ADMIN_NEW_PATIENT_TEXT_TOO_LONG_ERROR",
            params: { max: LIMITS.alternatePhone },
          }
        : undefined,
    uid: textError(draft.uid, LIMITS.shortText) ?? undefined,
    referredBy: textError(draft.referredBy, LIMITS.shortText) ?? undefined,
    occupation: textError(draft.occupation, LIMITS.shortText) ?? undefined,
    activityLevel:
      textError(draft.activityLevel, LIMITS.shortText) ?? undefined,
    notes: textError(draft.notes, LIMITS.longText) ?? undefined,
    medication: textError(draft.medication, LIMITS.longText) ?? undefined,
    medicalHistory:
      textError(draft.medicalHistory, LIMITS.longText) ?? undefined,
    surgicalHistory:
      textError(draft.surgicalHistory, LIMITS.longText) ?? undefined,
    familyHistory: textError(draft.familyHistory, LIMITS.longText) ?? undefined,
    allergyHistory:
      textError(draft.allergyHistory, LIMITS.longText) ?? undefined,
  };
  return Object.fromEntries(
    Object.entries(found).filter(([, error]) => error),
  ) as FieldErrors;
}

/** Local calendar date as `YYYY-MM-DD`. */
export function localToday(now: Date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
