import { z } from "zod";

const int = z.number().int();

export type PlanStatus = "NOT_SET" | "DRAFT" | "PUBLISHED";
const STATUS: Record<string, PlanStatus> = {
  "Not set": "NOT_SET",
  Draft: "DRAFT",
  Published: "PUBLISHED",
};
export const LIST_FILTERS = ["all", "not_set", "draft", "published"] as const;
export type ListFilter = (typeof LIST_FILTERS)[number];

const erpList = z.object({
  page: int,
  page_size: int,
  total: int.nonnegative(),
  patients: z.array(
    z.object({
      patient: z.string(),
      patient_name: z.string().nullable(),
      status: z.string(),
      has_draft: z.boolean(),
      last_published: z.string().nullable(),
      planned_calories: int.nullable(),
      target_calories: int.nullable(),
    }),
  ),
});

export type PlanRow = {
  patientId: string;
  patientName: string;
  status: PlanStatus;
  hasDraft: boolean;
  /** UTC ISO with milliseconds, or null. */
  lastPublished: string | null;
  plannedCalories: number | null;
  targetCalories: number | null;
};
export type PlanList = {
  page: number;
  pageSize: number;
  total: number;
  rows: PlanRow[];
};

export function mapPlanList(input: unknown): PlanList {
  const d = erpList.parse(input);
  return {
    page: d.page,
    pageSize: d.page_size,
    total: d.total,
    rows: d.patients.map((p) => ({
      patientId: p.patient,
      patientName: p.patient_name ?? p.patient,
      status: STATUS[p.status] ?? "NOT_SET",
      hasDraft: p.has_draft,
      lastPublished: p.last_published,
      plannedCalories: p.planned_calories,
      targetCalories: p.target_calories,
    })),
  };
}

const values = z.object({
  calories: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  fibre: z.number(),
});
const erpItem = z.object({
  row: z.string(),
  food_id: z.string(),
  food_name: z.string(),
  quantity: z.number(),
  measure: z.string(),
  grams: z.number().nullable(),
  calories: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  fibre: z.number(),
  note: z.string().nullable(),
});
const erpPlan = z.object({
  id: z.string(),
  version: int.nullable(),
  status: z.string(),
  plan_name: z.string().nullable(),
  start_date: z.string(),
  same_every_day: z.boolean(),
  published_at: z.string().nullable(),
  published_by_name: z.string().nullable(),
  saved_at: z.string(),
  saved_by_name: z.string().nullable(),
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
          planned: z.number(),
          items: z.array(erpItem),
        }),
      ),
    }),
  ),
});

export type DietValues = z.infer<typeof values>;
export type PlanItem = {
  row: string;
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
  note: string | null;
};
export type PlanMeal = {
  key: string;
  name: string;
  time: string | null;
  target: number | null;
  planned: number;
  items: PlanItem[];
};
export type PlanDay = { day: string; totals: DietValues; meals: PlanMeal[] };
export type Plan = {
  id: string;
  version: number | null;
  status: string;
  name: string | null;
  startDate: string;
  sameEveryDay: boolean;
  publishedAt: string | null;
  publishedBy: string | null;
  savedAt: string;
  savedBy: string | null;
  days: PlanDay[];
};

const plan = (p: z.infer<typeof erpPlan>): Plan => ({
  id: p.id,
  version: p.version,
  status: p.status,
  name: p.plan_name,
  startDate: p.start_date,
  sameEveryDay: p.same_every_day,
  publishedAt: p.published_at,
  publishedBy: p.published_by_name,
  savedAt: p.saved_at,
  savedBy: p.saved_by_name,
  days: p.days.map((d) => ({
    day: d.day,
    totals: d.totals,
    meals: d.meals.map((m) => ({
      key: m.key,
      name: m.meal_name,
      time: m.time,
      target: m.target,
      planned: m.planned,
      items: m.items.map((i) => ({
        row: i.row,
        foodId: i.food_id,
        name: i.food_name,
        quantity: i.quantity,
        measure: i.measure,
        grams: i.grams,
        calories: i.calories,
        protein: i.protein,
        carbs: i.carbs,
        fat: i.fat,
        fibre: i.fibre,
        note: i.note,
      })),
    })),
  })),
});

export const mapPlan = (input: unknown): Plan => plan(erpPlan.parse(input));

export type PlanVersion = {
  id: string;
  version: number;
  live: boolean;
  planName: string | null;
  publishedAt: string;
  publishedBy: string | null;
  startDate: string;
};
export type Builder = {
  hadConsult: boolean;
  targets: DietValues | null;
  draft: Plan | null;
  published: Plan | null;
  versions: PlanVersion[];
};

export function mapBuilder(input: unknown): Builder {
  const d = z
    .object({
      had_consult: z.boolean(),
      targets: values.nullable(),
      draft: erpPlan.nullable(),
      published: erpPlan.nullable(),
      versions: z.array(
        z.object({
          id: z.string(),
          version: int,
          live: z.boolean(),
          plan_name: z.string().nullable(),
          published_at: z.string(),
          published_by_name: z.string().nullable(),
          start_date: z.string(),
        }),
      ),
    })
    .parse(input);
  return {
    hadConsult: d.had_consult,
    targets: d.targets,
    draft: d.draft ? plan(d.draft) : null,
    published: d.published ? plan(d.published) : null,
    versions: d.versions.map((v) => ({
      id: v.id,
      version: v.version,
      live: v.live,
      planName: v.plan_name,
      publishedAt: v.published_at,
      publishedBy: v.published_by_name,
      startDate: v.start_date,
    })),
  };
}

/** A day more than 10% from today's calorie target (exactly 10% is fine): the way and the amount. */
export function dayWarning(
  calories: number,
  target: number | null | undefined,
): { way: "OVER" | "UNDER"; kcal: number } | null {
  if (!target) return null;
  const diff = calories - target;
  if (Math.abs(diff) * 10 <= target) return null;
  return { way: diff > 0 ? "OVER" : "UNDER", kcal: Math.round(Math.abs(diff)) };
}
