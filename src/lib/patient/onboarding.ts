import type { LabelTranslator } from "@/types";

/** Steps 1-5 are done by the patient in the app, 6-7 by the clinic (Onboarding FRD §13.4). */
export const PATIENT_STEPS = [1, 2, 3, 4, 5] as const;
export const CLINIC_STEPS = [6, 7] as const;

export type OnboardingStatus =
  | "AWAITING_PATIENT"
  /** The patient chose "Skip for now" and has not submitted (counts as pending). */
  | "SKIPPED_BY_PATIENT"
  | "PENDING_CLINIC"
  | "COMPLETE";
export type BadgeTone = "neutral" | "warning" | "success";

export type OnboardingResult = {
  status: OnboardingStatus;
  /** How many of steps 1-5 are done. */
  done: number;
  tone: BadgeTone;
};

/** Derive the onboarding status from the numbers of the steps that are completed. */
export function deriveOnboardingStatus(
  completedSteps: readonly number[],
): OnboardingResult {
  const set = new Set(completedSteps);
  const done = PATIENT_STEPS.filter((step) => set.has(step)).length;
  if (done < PATIENT_STEPS.length)
    return { status: "AWAITING_PATIENT", done, tone: "neutral" };
  const clinicDone = CLINIC_STEPS.every((step) => set.has(step));
  return clinicDone
    ? { status: "COMPLETE", done, tone: "success" }
    : { status: "PENDING_CLINIC", done, tone: "warning" };
}

/** Badge text from the label catalogue. */
export function onboardingBadgeText(
  result: OnboardingResult,
  t: LabelTranslator,
) {
  if (result.status === "COMPLETE")
    return t("PATIENT_ONBOARDING_COMPLETE_BADGE");
  if (result.status === "SKIPPED_BY_PATIENT")
    return t("PATIENT_ONBOARDING_SKIPPED_BADGE");
  if (result.status === "PENDING_CLINIC")
    return t("PATIENT_ONBOARDING_PENDING_CLINIC_BADGE");
  return t("PATIENT_ONBOARDING_AWAITING_PATIENT_BADGE", { done: result.done });
}
