import { z } from "zod";
import { formatFlagDay } from "@/lib/wellbeing/flags";

const values = z.object({
  calories: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  fibre: z.number(),
});
const item = z.object({
  row: z.string(),
  food_name: z.string(),
  quantity: z.number(),
  measure: z.string(),
  calories: z.number(),
  note: z.string().nullable(),
});
const plan = z.object({
  id: z.string(),
  version: z.number().nullable(),
  plan_name: z.string().nullable(),
  start_date: z.string(),
  published_at: z.string().nullable(),
  published_by_name: z.string().nullable(),
  same_every_day: z.boolean(),
  days: z.array(
    z.object({
      day: z.string(),
      totals: values,
      meals: z.array(
        z.object({
          key: z.string(),
          meal_name: z.string(),
          time: z.string().nullable(),
          target: z.number().nullable(),
          items: z.array(item),
        }),
      ),
    }),
  ),
});
const builder = z.object({
  published: plan.nullable(),
  targets: values.nullable(),
  versions: z.array(
    z.object({
      id: z.string(),
      version: z.number(),
      live: z.boolean(),
      published_at: z.string(),
      published_by_name: z.string().nullable(),
      start_date: z.string(),
    }),
  ),
});

export type DietValues = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
};
export type DietPlan = {
  version: number | null;
  name: string | null;
  startDate: string;
  publishedAt: string | null;
  publishedBy: string | null;
  sameEveryDay: boolean;
  /** "all" when the plan is the same every day, else mon to sun. */
  days: {
    day: string;
    totals: DietValues;
    meals: {
      key: string;
      name: string;
      time: string | null;
      target: number | null;
      items: {
        row: string;
        name: string;
        quantity: number;
        measure: string;
        calories: number;
        note: string | null;
      }[];
    }[];
  }[];
};
export type DietPlanView = {
  /** The newest published version; a draft is the dietitian's work and is not shown here. */
  published: DietPlan | null;
  targets: DietValues | null;
  versions: {
    id: string;
    version: number;
    live: boolean;
    publishedAt: string;
    publishedBy: string | null;
    startDate: string;
  }[];
};

export const mapDietPlan = (data: unknown): DietPlanView => {
  const b = builder.parse(data);
  const p = b.published;
  return {
    published: p && {
      version: p.version,
      name: p.plan_name,
      startDate: p.start_date,
      publishedAt: p.published_at,
      publishedBy: p.published_by_name,
      sameEveryDay: p.same_every_day,
      days: p.days.map((d) => ({
        day: d.day,
        totals: d.totals,
        meals: d.meals.map((m) => ({
          key: m.key,
          name: m.meal_name,
          time: m.time,
          target: m.target,
          items: m.items.map((i) => ({
            row: i.row,
            name: i.food_name,
            quantity: i.quantity,
            measure: i.measure,
            calories: i.calories,
            note: i.note,
          })),
        })),
      })),
    },
    targets: b.targets,
    versions: b.versions.map((v) => ({
      id: v.id,
      version: v.version,
      live: v.live,
      publishedAt: v.published_at,
      publishedBy: v.published_by_name,
      startDate: v.start_date,
    })),
  };
};

/** "08:00" → "8:00 AM". */
export const clock = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

/** "2026-12-14T04:52:31.123Z" or "2026-12-14" → "14 Dec 2026". */
export const longDay = (iso: string) =>
  `${formatFlagDay(iso.slice(0, 10))} ${iso.slice(0, 4)}`;
