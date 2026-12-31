export type DurationPeriod = "Hour" | "Day" | "Week" | "Month";
export type ChangeType = "Start" | "Step-up" | "Step-down" | "Maintain";
export type WhenToTake =
  | "After food"
  | "Before food"
  | "With food"
  | "Empty stomach"
  | "At bedtime"
  | "Any time";
export type Meal = "breakfast" | "lunch" | "dinner";
export type MedicineStatus = "ONGOING" | "FINISHED" | "STOPPED";
export type StepState = "current" | "future" | "past";

/** Calendar dates are `YYYY-MM-DD`; times are `HH:MM` (24-hour). */
export type Dosage = {
  /** Dose times from the Prescription dosage master. */
  times: string[];
  when: WhenToTake;
  /** 0 = Sunday ... 6 = Saturday, for a weekly dosage. */
  weeklyDay?: number | null;
};

export type MedicineStep = {
  start: string;
  durationNumber: number;
  durationPeriod: DurationPeriod;
  change: ChangeType;
  dosage: Dosage;
};

export type Medicine = {
  id: string;
  name: string;
  steps: MedicineStep[];
  /** A Stop line: the medicine is Stopped from this date on. */
  stopDate?: string | null;
  /** Order first prescribed (smaller = earlier). */
  order: number;
};

/** A window of the day from the Medicine slots master; it may wrap midnight. */
export type Slot = {
  id: string;
  name: string;
  from: string;
  to: string;
  meal?: Meal | null;
};

/** Raised for input the rules cannot accept; the UI shows one generic error. */
export class MedicineRuleError extends Error {
  constructor(readonly reason: string) {
    super(`medicine_rule:${reason}`);
    this.name = "MedicineRuleError";
  }
}
