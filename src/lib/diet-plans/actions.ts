import { z } from "zod";

const weekday = z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]);
const anyDay = z.enum(["all", "mon", "tue", "wed", "thu", "fri", "sat", "sun"]);

export const copyDayInput = z.object({
  from_day: weekday,
  to_days: z.array(weekday).min(1).max(6),
});

export const copyMealInput = z.object({
  day: anyDay,
  meal: z.string().min(1).max(40),
  to: z
    .array(z.object({ day: anyDay, meal: z.string().min(1).max(40) }))
    .min(1)
    .max(60),
});
