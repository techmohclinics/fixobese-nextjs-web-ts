import { z } from "zod";

const cell = z.enum(["done", "not_done", "pending", "rest"]).nullable();
const erp = z.object({
  grid: z.object({
    start: z.string(),
    end: z.string(),
    days: z.array(z.object({ date: z.string(), rest: z.boolean() })),
    rows: z.array(z.object({ exercise: z.string(), cells: z.array(cell) })),
  }),
  plan: z
    .object({
      plan: z.string(),
      plan_name: z.string().nullable(),
      start_date: z.string(),
      end_date: z.string(),
      completion: z.object({
        done: z.number(),
        planned: z.number(),
        percent: z.number().nullable(),
        weeks: z.array(
          z.object({
            week: z.number(),
            done: z.number(),
            planned: z.number(),
            percent: z.number().nullable(),
          }),
        ),
      }),
    })
    .nullable(),
  weight: z.array(
    z.object({
      exercise: z.string(),
      points: z.array(z.object({ date: z.string(), weight: z.number() })),
    }),
  ),
  past_plans: z.array(
    z.object({
      plan: z.string(),
      plan_name: z.string().nullable(),
      start_date: z.string(),
      end_date: z.string(),
      percent: z.number().nullable(),
    }),
  ),
});

export type GridCell = "done" | "not_done" | "pending" | "rest" | null;
export type Completion = {
  done: number;
  planned: number;
  percent: number | null;
};
export type Progress = {
  grid: {
    start: string;
    end: string;
    days: { date: string; rest: boolean }[];
    rows: { exercise: string; cells: GridCell[] }[];
  };
  plan: {
    id: string;
    name: string | null;
    startDate: string;
    endDate: string;
    completion: Completion & { weeks: (Completion & { week: number })[] };
  } | null;
  weight: { exercise: string; points: { date: string; weight: number }[] }[];
  pastPlans: {
    id: string;
    name: string | null;
    startDate: string;
    endDate: string;
    percent: number | null;
  }[];
};

/** `portal.trainer.trainer_progress`: the Progress tab, already counted by the ERP (trainer exercises only). */
export const mapProgress = (data: unknown): Progress => {
  const d = erp.parse(data);
  return {
    grid: d.grid,
    plan: d.plan && {
      id: d.plan.plan,
      name: d.plan.plan_name,
      startDate: d.plan.start_date,
      endDate: d.plan.end_date,
      completion: d.plan.completion,
    },
    weight: d.weight,
    pastPlans: d.past_plans.map((p) => ({
      id: p.plan,
      name: p.plan_name,
      startDate: p.start_date,
      endDate: p.end_date,
      percent: p.percent,
    })),
  };
};

export const progressQuery = z.object({
  patient: z.string().trim().min(1).max(140),
  weekOf: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  plan: z.string().trim().min(1).max(140).optional(),
});
