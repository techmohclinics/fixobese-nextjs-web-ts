import type { LabelTranslator, UiLabelKey } from "@/types";
import { addDays, addMonths, formatDayMonth, formatStepRange } from "./dates";
import {
  MedicineRuleError,
  type ChangeType,
  type Medicine,
  type MedicineStatus,
  type MedicineStep,
  type StepState,
} from "./types";

function checkStep(step: MedicineStep) {
  const valid =
    Number.isInteger(step.durationNumber) && step.durationNumber >= 1;
  if (!valid) throw new MedicineRuleError("invalid_duration");
  if (!["Hour", "Day", "Week", "Month"].includes(step.durationPeriod))
    throw new MedicineRuleError("invalid_period");
}

/** Last day of the step (inclusive): start + duration - 1 day; hours count as one day. */
export function computeStepEnd(step: MedicineStep) {
  checkStep(step);
  switch (step.durationPeriod) {
    case "Hour":
      return step.start;
    case "Day":
      return addDays(step.start, step.durationNumber - 1);
    case "Week":
      return addDays(step.start, step.durationNumber * 7 - 1);
    case "Month":
      return addDays(addMonths(step.start, step.durationNumber), -1);
  }
}

/** '4 weeks', '10 days', '3 months', '1 week' (singular forms are proposed wording). */
export function stepLength(step: MedicineStep, t: LabelTranslator) {
  checkStep(step);
  const count = (
    n: number,
    one: UiLabelKey & `MEDICINE_${string}`,
    many: UiLabelKey & `MEDICINE_${string}`,
  ) => (n === 1 ? t(one as never) : t(many as never, { n } as never));
  const { durationNumber: n, durationPeriod: period } = step;
  if (period === "Hour") return t("MEDICINE_STEP_LENGTH_DAY_ONE_LABEL");
  if (period === "Month")
    return count(
      n,
      "MEDICINE_STEP_LENGTH_MONTH_ONE_LABEL",
      "MEDICINE_STEP_LENGTH_MONTHS_LABEL",
    );
  const days = period === "Week" ? n * 7 : n;
  if (days % 7 === 0)
    return count(
      days / 7,
      "MEDICINE_STEP_LENGTH_WEEK_ONE_LABEL",
      "MEDICINE_STEP_LENGTH_WEEKS_LABEL",
    );
  return count(
    days,
    "MEDICINE_STEP_LENGTH_DAY_ONE_LABEL",
    "MEDICINE_STEP_LENGTH_DAYS_LABEL",
  );
}

/** '01 – 28 Jul 2026 · 4 weeks'. */
export function stepRangeText(step: MedicineStep, t: LabelTranslator) {
  return t("MEDICINE_STEP_RANGE_LABEL", {
    range: formatStepRange(step.start, computeStepEnd(step)),
    length: stepLength(step, t),
  });
}

/** The step with the greatest start date; two steps on one start date are an error. */
export function latestStep(medicine: Medicine) {
  if (medicine.steps.length === 0) throw new MedicineRuleError("no_steps");
  const starts = new Set<string>();
  for (const step of medicine.steps) {
    if (starts.has(step.start)) throw new MedicineRuleError("duplicate_step");
    starts.add(step.start);
  }
  return medicine.steps.reduce((a, b) => (b.start > a.start ? b : a));
}

/** Stopped (stop date <= today), else Ongoing while the latest step has not ended, else Finished. */
export function deriveMedicineStatus(
  medicine: Medicine,
  today: string,
): MedicineStatus {
  const latest = latestStep(medicine);
  if (medicine.stopDate && medicine.stopDate <= today) return "STOPPED";
  return computeStepEnd(latest) >= today ? "ONGOING" : "FINISHED";
}

/** `current` / `future` / `past`; only the current step of an Ongoing medicine is highlighted. */
export function stepState(
  medicine: Medicine,
  step: MedicineStep,
  today: string,
): { state: StepState; highlighted: boolean } {
  const state: StepState =
    step.start > today
      ? "future"
      : computeStepEnd(step) >= today
        ? "current"
        : "past";
  return {
    state,
    highlighted:
      state === "current" &&
      deriveMedicineStatus(medicine, today) === "ONGOING",
  };
}

export const stepStartsText = (step: MedicineStep, t: LabelTranslator) =>
  t("MEDICINE_STEP_STARTS_LABEL", { date: formatDayMonth(step.start) });

/** Ongoing and the latest step ends within `endingSoonDays` days (today <= end <= today + N). */
export function isEndingSoon(
  medicine: Medicine,
  today: string,
  endingSoonDays: number,
) {
  if (!Number.isInteger(endingSoonDays) || endingSoonDays < 0)
    throw new MedicineRuleError("invalid_setting");
  if (deriveMedicineStatus(medicine, today) !== "ONGOING") return false;
  const end = computeStepEnd(latestStep(medicine));
  return end >= today && end <= addDays(today, endingSoonDays);
}

const CHANGE_KEY = {
  Start: "MEDICINE_CHANGE_START_LABEL",
  "Step-up": "MEDICINE_CHANGE_STEP_UP_LABEL",
  "Step-down": "MEDICINE_CHANGE_STEP_DOWN_LABEL",
  Maintain: "MEDICINE_CHANGE_MAINTAIN_LABEL",
} as const satisfies Record<ChangeType, UiLabelKey>;

export function changeLabelKey(change: ChangeType) {
  const key = CHANGE_KEY[change];
  if (!key) throw new MedicineRuleError("invalid_change");
  return key;
}

export type StatusFilter = "ALL" | "ONGOING" | "FINISHED" | "STOPPED";

/** Dose history filter chips; Finished never includes a Stopped medicine. */
export function filterByStatus(
  medicines: Medicine[],
  filter: StatusFilter,
  today: string,
) {
  if (filter === "ALL") return medicines;
  return medicines.filter(
    (medicine) => deriveMedicineStatus(medicine, today) === filter,
  );
}

export const STATUS_LABEL_KEY = {
  ONGOING: "MEDICINE_STATUS_ONGOING_BADGE",
  FINISHED: "MEDICINE_STATUS_FINISHED_BADGE",
  STOPPED: "MEDICINE_STATUS_STOPPED_BADGE",
} as const satisfies Record<MedicineStatus, UiLabelKey>;
