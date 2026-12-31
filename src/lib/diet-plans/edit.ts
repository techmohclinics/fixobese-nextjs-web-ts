import type { DietValues, Plan } from "@/lib/diet-plans/types";

export const WEEKDAYS = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
  "sun",
] as const;
export const MAX_ITEMS_PER_MEAL = 15;
export const MAX_NAME = 60;
export const MAX_NOTE = 100;

/** One food in the editor. `row` is the ERP's item ID while the item is unchanged; a changed or new item has none. */
export type EditItem = {
  id: string;
  row: string | null;
  foodId: string;
  name: string;
  quantity: number;
  measure: string;
  grams: number | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  note: string;
};
export type Slot = {
  key: string;
  name: string;
  target: number | null;
  /** HH:MM the meal starts at when the plan has no time of its own yet. */
  time?: string | null;
};
/** day key ("all" or mon..sun) -> meal key -> items */
export type EditDays = Record<string, Record<string, EditItem[]>>;
export type EditPlan = {
  name: string;
  startDate: string;
  sameEveryDay: boolean;
  /** Meal key -> HH:MM; empty for a slot that keeps its default time. */
  times: Record<string, string>;
  days: EditDays;
};

let counter = 0;
export const newId = () => `e${++counter}`;

/** The editor's starting point: the plan to build on (the draft, else the published version, else empty). */
export function fromPlan(
  plan: Plan | null,
  slots: Slot[],
  today: string,
): { edit: EditPlan; slots: Slot[] } {
  if (!plan) {
    return {
      slots,
      edit: {
        name: "",
        startDate: today,
        sameEveryDay: true,
        times: Object.fromEntries(
          slots.filter((s) => s.time).map((s) => [s.key, s.time as string]),
        ),
        days: { all: Object.fromEntries(slots.map((s) => [s.key, []])) },
      },
    };
  }
  const times: Record<string, string> = {};
  const days: EditDays = {};
  for (const d of plan.days) {
    days[d.day] = {};
    for (const m of d.meals) {
      if (m.time && !times[m.key]) times[m.key] = m.time;
      days[d.day][m.key] = m.items.map((i) => ({
        id: newId(),
        row: i.row,
        foodId: i.foodId,
        name: i.name,
        quantity: i.quantity,
        measure: i.measure,
        grams: i.grams,
        calories: i.calories,
        protein: i.protein,
        carbs: i.carbs,
        fat: i.fat,
        fibre: i.fibre,
        note: i.note ?? "",
      }));
    }
  }
  const first = plan.days[0];
  return {
    slots: first
      ? first.meals.map((m) => ({ key: m.key, name: m.name, target: m.target }))
      : slots,
    edit: {
      name: plan.name ?? "",
      // A new draft cannot start in the past, whatever the live plan's start date was.
      startDate: plan.startDate < today ? today : plan.startDate,
      sameEveryDay: plan.sameEveryDay,
      times,
      days,
    },
  };
}

export const sumCalories = (items: EditItem[]) =>
  Math.round(items.reduce((n, i) => n + i.calories, 0));

export function dayTotals(meals: Record<string, EditItem[]>): DietValues {
  const all = Object.values(meals).flat();
  const sum = (f: (i: EditItem) => number) =>
    Math.round(all.reduce((n, i) => n + f(i), 0) * 10) / 10;
  return {
    calories: Math.round(all.reduce((n, i) => n + i.calories, 0)),
    protein: sum((i) => i.protein),
    carbs: sum((i) => i.carbs),
    fat: sum((i) => i.fat),
    fibre: sum((i) => i.fibre),
  };
}

const cloneItems = (items: EditItem[]) =>
  items.map((i) => ({ ...i, id: newId() }));
const cloneDay = (meals: Record<string, EditItem[]>) =>
  Object.fromEntries(Object.entries(meals).map(([k, v]) => [k, cloneItems(v)]));

/** Same every day turned off: each weekday starts as a copy of the one day, so nothing is lost. */
export function splitDays(days: EditDays): EditDays {
  const one = days.all ?? {};
  return Object.fromEntries(WEEKDAYS.map((d) => [d, cloneDay(one)]));
}

/** Do the seven days hold different food? (Decides whether turning the toggle on needs a confirmation.) */
export function daysDiffer(days: EditDays): boolean {
  const key = (d: string) =>
    JSON.stringify(
      Object.entries(days[d] ?? {})
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([meal, items]) => [
          meal,
          items.map((i) => [i.foodId, i.measure, i.quantity, i.note]),
        ]),
    );
  return WEEKDAYS.some((d) => key(d) !== key("mon"));
}

/** Same every day turned on: Monday's plan becomes the one plan. */
export function joinDays(days: EditDays): EditDays {
  return { all: cloneDay(days.mon ?? {}) };
}

export type SaveBody = {
  plan_name: string | null;
  start_date: string;
  same_every_day: boolean;
  meal_times: Record<string, string> | null;
  days: {
    day: string;
    meals: {
      meal: string;
      items: (
        | { row: string; note: string | null }
        | {
            food_id: string;
            measure: string;
            quantity: number;
            note: string | null;
          }
      )[];
    }[];
  }[];
};

/** What the ERP is sent: unchanged items by `row` (with their note again), new or changed items by food, measure and quantity. */
export function toSaveBody(edit: EditPlan, slots: Slot[]): SaveBody {
  const order = edit.sameEveryDay ? ["all"] : [...WEEKDAYS];
  const times = Object.fromEntries(
    Object.entries(edit.times).filter(([, t]) => t.trim() !== ""),
  );
  return {
    plan_name: edit.name.trim() === "" ? null : edit.name.trim(),
    start_date: edit.startDate,
    same_every_day: edit.sameEveryDay,
    meal_times: Object.keys(times).length ? times : null,
    days: order.map((day) => ({
      day,
      meals: slots.map((s) => ({
        meal: s.key,
        items: (edit.days[day]?.[s.key] ?? []).map((i) => {
          const note = i.note.trim() === "" ? null : i.note.trim();
          return i.row
            ? { row: i.row, note }
            : {
                food_id: i.foodId,
                measure: i.measure,
                quantity: i.quantity,
                note,
              };
        }),
      })),
    })),
  };
}

export type PlanProblem =
  "NAME_LONG" | "START_REQUIRED" | "START_PAST" | "TIME_INVALID";
export function problems(
  edit: EditPlan,
  today: string,
): Partial<Record<string, PlanProblem>> {
  const found: Partial<Record<string, PlanProblem>> = {};
  if (edit.name.trim().length > MAX_NAME) found.name = "NAME_LONG";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(edit.startDate))
    found.startDate = "START_REQUIRED";
  else if (edit.startDate < today) found.startDate = "START_PAST";
  for (const [meal, t] of Object.entries(edit.times))
    if (t.trim() !== "" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(t.trim()))
      found[`time:${meal}`] = "TIME_INVALID";
  return found;
}

/** Quantity as the ERP keeps it: up to two decimals, more than 0, at most 1000. */
export function validQuantity(text: string): number | null {
  const t = text.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const n = Number(t);
  return n > 0 && n <= 1000 ? n : null;
}
