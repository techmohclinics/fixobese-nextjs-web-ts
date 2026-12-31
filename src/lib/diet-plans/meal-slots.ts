import { z } from "zod";
import type { Slot } from "@/lib/diet-plans/edit";

const erpSlots = z.object({
  slots: z.array(
    z.object({
      key: z.string(),
      meal_name: z.string(),
      // HH:MM; the patient's own times are kept on their plan.
      default_time: z.string().nullable().optional(),
      // A percent of the day's calories; the slots add up to 100.
      calorie_share: z.number().nullable().optional(),
      shown_in_today: z.boolean().optional(),
      display_order: z.number().optional(),
    }),
  ),
});

export type MealSlot = {
  key: string;
  name: string;
  defaultTime: string | null;
  calorieShare: number | null;
};

/**
 * `portal.diet_plans.meal_slots` (`food_log.view`, no input): the meal rows for a patient with no
 * plan yet. The keys and their order are the same as a plan's `days[].meals`. In the ERP's
 * display order.
 */
export function mapMealSlots(input: unknown): MealSlot[] {
  return erpSlots
    .parse(input)
    .slots.map((s, i) => ({ s, i }))
    .sort(
      (a, b) =>
        (a.s.display_order ?? a.i) - (b.s.display_order ?? b.i) || a.i - b.i,
    )
    .map(({ s }) => ({
      key: s.key,
      name: s.meal_name,
      defaultTime: s.default_time ?? null,
      calorieShare: s.calorie_share ?? null,
    }));
}

/**
 * The builder's rows from the slots. A meal's calorie target is its share of the patient's daily
 * calorie target (none when the patient has no target yet); the time starts at the slot's default.
 */
export function slotsForBuilder(
  slots: MealSlot[],
  dailyCalories: number | null | undefined,
): Slot[] {
  return slots.map((s) => ({
    key: s.key,
    name: s.name,
    target:
      s.calorieShare !== null && dailyCalories
        ? Math.round((s.calorieShare / 100) * dailyCalories)
        : null,
    time: s.defaultTime,
  }));
}
