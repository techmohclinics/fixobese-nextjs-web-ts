import type { LabelTranslator } from "@/types";
import { clinicDateIso, clinicTimeHm, CLINIC_TIMEZONE } from "@/lib/patient";
import { addDays, weekdayOf } from "./dates";
import { computeStepEnd, deriveMedicineStatus } from "./rules";
import {
  MedicineRuleError,
  type Medicine,
  type MedicineStep,
  type Slot,
  type WhenToTake,
} from "./types";

/** Fixed order of "when to take" inside one slot. */
export const WHEN_ORDER: readonly WhenToTake[] = [
  "Empty stomach",
  "Before food",
  "With food",
  "After food",
  "At bedtime",
  "Any time",
];

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const checkTime = (value: string) => {
  if (!TIME.test(value)) throw new MedicineRuleError("invalid_time");
};

/** The slot whose window holds the time; windows may wrap midnight ('20:00 – 04:59'). */
export function slotForTime(time: string, slots: Slot[]) {
  checkTime(time);
  return (
    slots.find((slot) => {
      checkTime(slot.from);
      checkTime(slot.to);
      return slot.from <= slot.to
        ? time >= slot.from && time <= slot.to
        : time >= slot.from || time <= slot.to;
    }) ?? null
  );
}

export type DoseEntry = {
  medicine: Medicine;
  step: MedicineStep;
  time: string;
};
export type ScheduleGroup = {
  /** `null` = a dose that falls in no slot ('Other times'). */
  slot: Slot | null;
  when: WhenToTake;
  entries: DoseEntry[];
};

/**
 * Doses of one day grouped by (slot, when to take). A step counts when
 * start <= date <= end and the medicine is not stopped on or before the date;
 * weekly dosages only on their weekday. `onUnslotted` receives a dose that fits no slot.
 */
export function buildScheduleForDate(
  medicines: Medicine[],
  slots: Slot[],
  date: string,
  onUnslotted?: (entry: DoseEntry) => void,
): ScheduleGroup[] {
  const groups = new Map<string, ScheduleGroup>();
  for (const medicine of medicines) {
    if (medicine.stopDate && medicine.stopDate <= date) continue;
    for (const step of medicine.steps) {
      if (step.start > date || computeStepEnd(step) < date) continue;
      const { weeklyDay } = step.dosage;
      if (
        weeklyDay !== undefined &&
        weeklyDay !== null &&
        weeklyDay !== weekdayOf(date)
      )
        continue;
      for (const time of step.dosage.times) {
        const slot = slotForTime(time, slots);
        const entry = { medicine, step, time };
        if (!slot) onUnslotted?.(entry);
        const key = `${slot?.id ?? "other"}|${step.dosage.when}`;
        const group = groups.get(key) ?? {
          slot,
          when: step.dosage.when,
          entries: [],
        };
        group.entries.push(entry);
        groups.set(key, group);
      }
    }
  }
  const slotIndex = (slot: Slot | null) =>
    slot ? slots.findIndex((s) => s.id === slot.id) : slots.length;
  return [...groups.values()]
    .sort(
      (a, b) =>
        slotIndex(a.slot) - slotIndex(b.slot) ||
        WHEN_ORDER.indexOf(a.when) - WHEN_ORDER.indexOf(b.when),
    )
    .map((group) => ({
      ...group,
      entries: [...group.entries].sort(
        (a, b) => a.medicine.order - b.medicine.order,
      ),
    }));
}

const MEAL_KEY = {
  breakfast: "MEDICINE_MEAL_BREAKFAST_LABEL",
  lunch: "MEDICINE_MEAL_LUNCH_LABEL",
  dinner: "MEDICINE_MEAL_DINNER_LABEL",
} as const;

/** 'After dinner', 'Empty stomach', 'At bedtime', 'Any time'. */
export function whenText(
  slot: Slot | null,
  when: WhenToTake,
  t: LabelTranslator,
) {
  const meal = slot?.meal ? t(MEAL_KEY[slot.meal]) : null;
  if (meal) {
    if (when === "After food")
      return t("MEDICINE_WHEN_AFTER_MEAL_LABEL", { meal });
    if (when === "Before food")
      return t("MEDICINE_WHEN_BEFORE_MEAL_LABEL", { meal });
    if (when === "With food")
      return t("MEDICINE_WHEN_WITH_MEAL_LABEL", { meal });
  }
  switch (when) {
    case "After food":
      return t("MEDICINE_WHEN_AFTER_FOOD_LABEL");
    case "Before food":
      return t("MEDICINE_WHEN_BEFORE_FOOD_LABEL");
    case "With food":
      return t("MEDICINE_WHEN_WITH_FOOD_LABEL");
    case "Empty stomach":
      return t("MEDICINE_WHEN_EMPTY_STOMACH_LABEL");
    case "At bedtime":
      return t("MEDICINE_WHEN_BEDTIME_LABEL");
    case "Any time":
      return t("MEDICINE_WHEN_ANY_TIME_LABEL");
  }
}

/** 'Night · After dinner'; with `withWindow`, 'Night · After dinner (20:00 – 04:59)'. */
export function groupHeading(
  group: Pick<ScheduleGroup, "slot" | "when">,
  t: LabelTranslator,
  withWindow = false,
) {
  const slotName = group.slot
    ? group.slot.name
    : t("MEDICINE_SLOT_OTHER_LABEL");
  const heading = t("MEDICINE_SLOT_HEADING_LABEL", {
    slot: slotName,
    when: whenText(group.slot, group.when, t),
  });
  return withWindow && group.slot
    ? t("MEDICINE_SLOT_HEADING_WINDOW_LABEL", {
        heading,
        from: group.slot.from,
        to: group.slot.to,
      })
    : heading;
}

/** 'every Wednesday'. */
const WEEKDAY_KEYS = [
  "COMMON_WEEKDAY_SUNDAY",
  "COMMON_WEEKDAY_MONDAY",
  "COMMON_WEEKDAY_TUESDAY",
  "COMMON_WEEKDAY_WEDNESDAY",
  "COMMON_WEEKDAY_THURSDAY",
  "COMMON_WEEKDAY_FRIDAY",
  "COMMON_WEEKDAY_SATURDAY",
] as const;
export function weeklyDayText(day: number, t: LabelTranslator) {
  const key = WEEKDAY_KEYS[day];
  if (!key) throw new MedicineRuleError("invalid_weekday");
  return t("MEDICINE_WEEKLY_DAY_LABEL", { weekday: t(key) });
}

/** First slot (master order) that starts after `time` and has a dose. */
function firstSlotGroup(
  groups: ScheduleGroup[],
  slots: Slot[],
  after: string | null,
) {
  for (const slot of slots) {
    if (after !== null && slot.from <= after) continue;
    const inSlot = groups.filter((group) => group.slot?.id === slot.id);
    if (inSlot.length) return inSlot;
  }
  return null;
}

/**
 * 'After dinner · Metformin', '… +2 more', or 'Tomorrow · After breakfast · Metformin'.
 * `null` when there is no dose today after now and none tomorrow (UI shows '—').
 */
export function nextDose(
  medicines: Medicine[],
  slots: Slot[],
  now: Date,
  t: LabelTranslator,
  timeZone = CLINIC_TIMEZONE,
) {
  const today = clinicDateIso(now, timeZone);
  const clock = clinicTimeHm(now, timeZone);
  const ongoing = medicines.filter(
    (m) => deriveMedicineStatus(m, today) === "ONGOING",
  );
  const build = (
    inSlot: ScheduleGroup[] | null,
    tomorrow: boolean,
  ): string | null => {
    if (!inSlot) return null;
    const first = inSlot[0];
    const names = [
      ...new Map(
        inSlot.flatMap((g) => g.entries).map((e) => [e.medicine.id, e]),
      ).values(),
    ].sort((a, b) => a.medicine.order - b.medicine.order);
    const slotHeading = whenText(first.slot, first.when, t);
    const medicine = names[0].medicine.name;
    const more = names.length - 1;
    if (tomorrow)
      return t("MEDICINE_NEXT_DOSE_TOMORROW_LABEL", { slotHeading, medicine });
    return more > 0
      ? t("MEDICINE_NEXT_DOSE_MORE_LABEL", { slotHeading, medicine, n: more })
      : t("MEDICINE_NEXT_DOSE_LABEL", { slotHeading, medicine });
  };
  const todays = firstSlotGroup(
    buildScheduleForDate(ongoing, slots, today),
    slots,
    clock,
  );
  if (todays) return build(todays, false);
  const tomorrowDate = addDays(today, 1);
  return build(
    firstSlotGroup(
      buildScheduleForDate(
        medicines.filter((m) => !m.stopDate || m.stopDate > tomorrowDate),
        slots,
        tomorrowDate,
      ),
      slots,
      null,
    ),
    true,
  );
}
