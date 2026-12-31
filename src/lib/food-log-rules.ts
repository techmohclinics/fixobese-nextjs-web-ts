/**
 * Food log calculation rules for the staff portals (ADM-133): pure functions that return
 * numbers and codes, never UI text and never read the clock or the time zone. The bands
 * are the portal's (Met 90 to 110 inclusive), not the patient app's colour bands. Items
 * keep the values saved when they were logged; nothing here recalculates them.
 */

export type ChipCode = "IN_PROGRESS" | "MET" | "UNDER" | "OVER" | "NO_TARGET";
export type MacroTotals = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
};

const hasTarget = (target: number | null | undefined): target is number =>
  typeof target === "number" && Number.isFinite(target) && target > 0;

/** Calories still to eat: never below 0. A missing target leaves nothing to compare, so 0. */
export const kcalLeft = (target: number | null | undefined, eaten: number) =>
  hasTarget(target) ? Math.max(0, target - eaten) : 0;

/** Eaten as a whole percentage of the target; null when there is no target (never divides by 0). */
export const percent = (
  eaten: number,
  target: number | null | undefined,
): number | null =>
  hasTarget(target) ? Math.round((eaten / target) * 100) : null;

/**
 * The chip for a day. Pass the unrounded percentage (eaten / target x 100) so 89.9 stays
 * Under and 110.1 stays Over. Today is always in progress; no target is NO_TARGET.
 */
export const statusChip = (
  percentValue: number | null | undefined,
  isToday: boolean,
): ChipCode => {
  if (
    percentValue === null ||
    percentValue === undefined ||
    Number.isNaN(percentValue)
  )
    return "NO_TARGET";
  if (isToday) return "IN_PROGRESS";
  if (percentValue < 90) return "UNDER";
  if (percentValue > 110) return "OVER";
  return "MET";
};

/** A meal's calorie target: its share of the day rounded to a whole Cal, unless an override is set. */
export const mealTarget = (
  dailyCalories: number,
  sharePercent: number,
  override?: number | null,
) =>
  override !== null && override !== undefined
    ? override
    : Math.round((dailyCalories * sharePercent) / 100);

const oneDecimal = (n: number) => Math.round(n * 10) / 10;

export type FoodItem = {
  calories: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  fibre?: number;
  grams?: number;
};
/**
 * Totals of logged items. Open question 23, as proposed: each item's calories are rounded
 * to a whole Cal as stored, then summed; grams and macros are summed to one decimal.
 */
export const sumItems = (items: readonly FoodItem[]) => ({
  calories: items.reduce((sum, i) => sum + Math.round(i.calories), 0),
  grams: oneDecimal(items.reduce((sum, i) => sum + (i.grams ?? 0), 0)),
  protein: oneDecimal(items.reduce((sum, i) => sum + (i.protein ?? 0), 0)),
  carbs: oneDecimal(items.reduce((sum, i) => sum + (i.carbs ?? 0), 0)),
  fat: oneDecimal(items.reduce((sum, i) => sum + (i.fat ?? 0), 0)),
  fibre: oneDecimal(items.reduce((sum, i) => sum + (i.fibre ?? 0), 0)),
});

export type WeekDay = {
  /** Number of logged entries that day; a day with none is not "logged". */
  entries: number;
  totals: MacroTotals;
  meals: readonly { eaten: number; target: number | null }[];
  /** The day has a published diet plan. */
  hasPlan?: boolean;
};
/**
 * Week summary: days logged, averages over the LOGGED days only (null when none; calories
 * whole, macros one decimal), meals strictly above their target, and plan coverage (days
 * with a plan out of the days given; null for an empty week).
 */
export const weekSummary = (days: readonly WeekDay[]) => {
  const logged = days.filter((d) => d.entries > 0);
  const average = (pick: (t: MacroTotals) => number, whole: boolean) => {
    if (logged.length === 0) return null;
    const mean =
      logged.reduce((sum, d) => sum + pick(d.totals), 0) / logged.length;
    return whole ? Math.round(mean) : oneDecimal(mean);
  };
  return {
    daysLogged: logged.length,
    average: {
      calories: average((t) => t.calories, true),
      protein: average((t) => t.protein, false),
      carbs: average((t) => t.carbs, false),
      fat: average((t) => t.fat, false),
      fibre: average((t) => t.fibre, false),
    },
    mealsOverTarget: days.reduce(
      (sum, d) =>
        sum +
        d.meals.filter((m) => hasTarget(m.target) && m.eaten > m.target).length,
      0,
    ),
    planCoverage:
      days.length === 0
        ? null
        : days.filter((d) => d.hasPlan).length / days.length,
  };
};
