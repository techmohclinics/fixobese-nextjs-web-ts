import { z } from "zod";

const values = z.object({
  calories: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  fibre: z.number(),
});
const chips = z.object({
  calories: z.string().nullable(),
  protein: z.string().nullable(),
  carbs: z.string().nullable(),
  fat: z.string().nullable(),
  fibre: z.string().nullable(),
});
const entry = z.object({
  id: z.string(),
  food_name: z.string(),
  quantity: z.number(),
  measure: z.string(),
  calories: z.number(),
  logged_via: z.string(),
});
const day = z.object({
  date: z.string(),
  totals: values,
  targets: values.nullable(),
  kcal_left: z.number().nullable(),
  percent: z.number().nullable(),
  chips: chips.nullable(),
  /** The published plan version in force that day (C22); null with no plan. */
  diet_plan: z
    .object({
      id: z.string(),
      version: z.number(),
      published_at: z.string(),
      published_by_name: z.string().nullable(),
    })
    .nullish(),
  meals: z.array(
    z.object({
      key: z.string(),
      meal_name: z.string(),
      eaten: z.number(),
      target: z.number().nullable(),
      items: z.array(entry),
    }),
  ),
});

export type Macro = "calories" | "protein" | "carbs" | "fat" | "fibre";
export type ChipStatus = "In progress" | "Met" | "Under" | "Over";
export type FoodDay = {
  date: string;
  totals: Record<Macro, number>;
  targets: Record<Macro, number> | null;
  kcalLeft: number | null;
  percent: number | null;
  chips: Record<Macro, ChipStatus | null> | null;
  /** Opens with `portal.diet_plans.version` (id); null when no plan applies. */
  dietPlan: {
    id: string;
    version: number;
    publishedAt: string;
    publishedBy: string | null;
  } | null;
  meals: {
    key: string;
    name: string;
    eaten: number;
    target: number | null;
    items: {
      id: string;
      name: string;
      quantity: number;
      measure: string;
      calories: number;
      via: string;
    }[];
  }[];
};

const CHIPS: ChipStatus[] = ["In progress", "Met", "Under", "Over"];
const chip = (v: string | null): ChipStatus | null =>
  CHIPS.find((c) => c === v) ?? null;

export const mapFoodDay = (data: unknown): FoodDay => {
  const d = day.parse(data);
  return {
    date: d.date,
    totals: d.totals,
    targets: d.targets,
    kcalLeft: d.kcal_left,
    percent: d.percent,
    chips: d.chips
      ? {
          calories: chip(d.chips.calories),
          protein: chip(d.chips.protein),
          carbs: chip(d.chips.carbs),
          fat: chip(d.chips.fat),
          fibre: chip(d.chips.fibre),
        }
      : null,
    dietPlan: d.diet_plan
      ? {
          id: d.diet_plan.id,
          version: d.diet_plan.version,
          publishedAt: d.diet_plan.published_at,
          publishedBy: d.diet_plan.published_by_name,
        }
      : null,
    meals: d.meals.map((m) => ({
      key: m.key,
      name: m.meal_name,
      eaten: m.eaten,
      target: m.target,
      items: m.items.map((i) => ({
        id: i.id,
        name: i.food_name,
        quantity: i.quantity,
        measure: i.measure,
        calories: i.calories,
        via: i.logged_via,
      })),
    })),
  };
};

export const mapLoggedDays = (data: unknown): string[] =>
  z.object({ days: z.array(z.string()) }).parse(data).days;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const isDay = (s: string | null | undefined): s is string =>
  !!s && DATE.test(s) && !Number.isNaN(Date.parse(s));

export const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
/** Monday to Sunday of the week holding `date`. */
export const weekOf = (date: string) => {
  const dow = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
  const monday = addDays(date, -dow);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
};
export const localToday = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

const weekSchema = z.object({
  days_logged: z.number(),
  averages: values.nullable(),
  average_targets: values.nullable(),
  meals_over_target: z.number(),
  logged_from_plan: z.string().nullable(),
});
export type FoodWeek = {
  daysLogged: number;
  averages: Record<Macro, number> | null;
  averageTargets: Record<Macro, number> | null;
  mealsOverTarget: number;
  /** The ERP's text, for example "18 of 28 planned meals"; null with no plan. */
  loggedFromPlan: string | null;
};
export const mapFoodWeek = (data: unknown): FoodWeek => {
  const w = weekSchema.parse(data);
  return {
    daysLogged: w.days_logged,
    averages: w.averages,
    averageTargets: w.average_targets,
    mealsOverTarget: w.meals_over_target,
    loggedFromPlan: w.logged_from_plan,
  };
};

const customFood = z.object({
  id: z.string(),
  food_name: z.string(),
  quantity: z.number(),
  measure: z.string(),
  calories: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  fibre: z.number(),
  flagged: z.boolean(),
  times_used: z.number(),
  added_on: z.string(),
});
export type CustomFood = {
  id: string;
  name: string;
  quantity: number;
  measure: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  /** The ERP marks a portion above 2,000 kcal for the dietitian to check. */
  flagged: boolean;
  timesUsed: number;
  addedOn: string;
};
export const mapCustomFoods = (data: unknown): CustomFood[] =>
  z
    .object({ custom_foods: z.array(customFood) })
    .parse(data)
    .custom_foods.map((f) => ({
      id: f.id,
      name: f.food_name,
      quantity: f.quantity,
      measure: f.measure,
      calories: f.calories,
      protein: f.protein,
      carbs: f.carbs,
      fat: f.fat,
      fibre: f.fibre,
      flagged: f.flagged,
      timesUsed: f.times_used,
      addedOn: f.added_on,
    }));
