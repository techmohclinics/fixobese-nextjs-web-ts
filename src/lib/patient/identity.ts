import type { LabelTranslator, UiLabelKey } from "@/types";

export type Sex = "F" | "M";

/** 'FXO-0042 · F · 34 yrs · Clinic A · Surat'. An unknown sex is left out, never 'undefined'. */
export function formatIdentityLine(
  patient: { id: string; sex?: Sex | null; age: number; clinic: string },
  t: LabelTranslator,
) {
  const base = { id: patient.id, age: patient.age, clinic: patient.clinic };
  if (!patient.sex) return t("PATIENT_IDENTITY_LINE_NO_SEX_LABEL", base);
  return t("PATIENT_IDENTITY_LINE_LABEL", {
    ...base,
    sex: t(
      patient.sex === "F"
        ? "PATIENT_SEX_FEMALE_LABEL"
        : "PATIENT_SEX_MALE_LABEL",
    ),
  });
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
