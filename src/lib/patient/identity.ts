import type { LabelTranslator, UiLabelKey } from "@/types";

export type Sex = "F" | "M";

/** 'FXO-0042 · F · 34 yrs · Clinic A · Surat'. An unknown sex or age is left out, never 'undefined' or '0 yrs'. */
export function formatIdentityLine(
  patient: {
    id: string;
    sex?: Sex | null;
    age?: number | null;
    clinic: string;
  },
  t: LabelTranslator,
) {
  const base = { id: patient.id, clinic: patient.clinic };
  const sex = patient.sex
    ? t(
        patient.sex === "F"
          ? "PATIENT_SEX_FEMALE_LABEL"
          : "PATIENT_SEX_MALE_LABEL",
      )
    : null;
  if (patient.age === null || patient.age === undefined) {
    return sex
      ? t("PATIENT_IDENTITY_LINE_NO_AGE_LABEL", { ...base, sex })
      : t("PATIENT_IDENTITY_LINE_NO_SEX_NO_AGE_LABEL", base);
  }
  const withAge = { ...base, age: patient.age };
  return sex
    ? t("PATIENT_IDENTITY_LINE_LABEL", { ...withAge, sex })
    : t("PATIENT_IDENTITY_LINE_NO_SEX_LABEL", withAge);
}

export const CONSULTANT_ROLES = [
  "COUNSELLOR",
  "ENDOCRINOLOGIST",
  "DIETITIAN",
  "PERSONAL_TRAINER",
] as const;
export type ConsultantRole = (typeof CONSULTANT_ROLES)[number];

// The FRD synonyms ("Gym coach", "Nutritionist") never reach the UI.
const ROLE_KEY = {
  COUNSELLOR: "PATIENT_ROLE_COUNSELLOR_LABEL",
  ENDOCRINOLOGIST: "COMMON_ROLE_ENDOCRINOLOGIST",
  DIETITIAN: "COMMON_ROLE_DIETITIAN",
  PERSONAL_TRAINER: "COMMON_ROLE_PERSONAL_TRAINER",
} as const satisfies Record<ConsultantRole, UiLabelKey>;

export function roleLabelKey(role: string) {
  const key = (ROLE_KEY as Record<string, UiLabelKey | undefined>)[role];
  if (!key) throw new Error("unknown_consultant_role");
  return key as (typeof ROLE_KEY)[ConsultantRole];
}
