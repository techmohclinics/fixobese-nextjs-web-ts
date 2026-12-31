import { addDays, parseDate } from "./dates";
import { computeStepEnd } from "./rules";
import {
  MedicineRuleError,
  type ChangeType,
  type Dosage,
  type DurationPeriod,
} from "./types";

/** A step with its last day worked out (inclusive). */
export type LineStep = {
  start: string;
  end: string;
  change: ChangeType;
  durationNumber: number;
  durationPeriod: DurationPeriod;
  dosage: Dosage;
};
export type CourseState = { steps: LineStep[]; stopDate: string | null };
export type PrescriptionLine =
  | {
      change: ChangeType;
      start: string;
      durationNumber: number;
      durationPeriod: DurationPeriod;
      dosage: Dosage;
    }
  | { change: "Stop"; start: string };

/**
 * One prescription line applied to a medicine's course (END-023 oracle for the server): an
 * ongoing step that overlaps the new start ends the day before; a Stop ends it the day before
 * and marks the course Stopped on the start date; a step that ended earlier is untouched.
 * Refused, never guessed: a stopped course, a start on or before an existing step's start
 * (this includes OD-new-19, a Stop on the day the current step started, pending a decision),
 * and an invalid date or duration. Pure: no clock, no time zone, no user text.
 */
export function applyPrescriptionLine(
  course: CourseState,
  line: PrescriptionLine,
): CourseState {
  parseDate(line.start);
  if (course.stopDate) throw new MedicineRuleError("course_stopped");
  if (course.steps.some((s) => s.start >= line.start))
    throw new MedicineRuleError(
      line.change === "Stop"
        ? "stop_on_step_start_day"
        : "start_not_after_steps",
    );
  const steps = course.steps.map((s) =>
    s.end >= line.start ? { ...s, end: addDays(line.start, -1) } : s,
  );
  if (line.change === "Stop") return { steps, stopDate: line.start };
  const end = computeStepEnd({
    start: line.start,
    durationNumber: line.durationNumber,
    durationPeriod: line.durationPeriod,
    change: line.change,
    dosage: line.dosage,
  });
  return {
    steps: [
      ...steps,
      {
        start: line.start,
        end,
        change: line.change,
        durationNumber: line.durationNumber,
        durationPeriod: line.durationPeriod,
        dosage: line.dosage,
      },
    ],
    stopDate: null,
  };
}

/** The weekly dose day (0 = Sunday): an ongoing weekly day wins, else the weekday of the start date. */
export function weeklyDayOf(
  start: string,
  ongoingWeeklyDay?: number | null,
): number {
  return ongoingWeeklyDay ?? parseDate(start).getUTCDay();
}
