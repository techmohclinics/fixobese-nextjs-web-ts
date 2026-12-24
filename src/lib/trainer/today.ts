import { z } from "zod";

const int = z.number().int();
const erpToday = z.object({
  date: z.string(),
  rows: z.array(
    z.object({
      patient: z.string(),
      patient_name: z.string().nullable(),
      age: int.nullable(),
      sex: z.string().nullable(),
      focus: z.string().nullable(),
      done: int.nonnegative(),
      total: int.nonnegative(),
      percent: int.nullable(),
      colour: z.enum(["grey", "yellow", "blue"]).nullable(),
      plan_status: z.string(),
    }),
  ),
});

export type PlanStatus = "ACTIVE" | "ENDING_SOON" | "FINISHED" | "NONE";
export type TodayRow = {
  patientId: string;
  name: string | null;
  age: number | null;
  sex: string | null;
  /** The day's Workout focus, or null (shown as nothing, never as a made-up text). */
  focus: string | null;
  done: number;
  total: number;
  percent: number | null;
  colour: "grey" | "yellow" | "blue" | null;
  planStatus: PlanStatus;
};
export type Today = { date: string; rows: TodayRow[] };

const STATUS: Record<string, PlanStatus> = {
  Active: "ACTIVE",
  "Ending soon": "ENDING_SOON",
  Finished: "FINISHED",
};

/** `portal.trainer.trainer_today`: the trainer's patients with trainer exercises planned today. The ERP counts and picks the ring colour. */
export function mapToday(input: unknown): Today {
  const d = erpToday.parse(input);
  return {
    date: d.date,
    rows: d.rows.map((r) => ({
      patientId: r.patient,
      name: r.patient_name,
      age: r.age,
      sex: r.sex,
      focus: r.focus,
      done: r.done,
      total: r.total,
      percent: r.percent,
      colour: r.colour,
      planStatus: STATUS[r.plan_status] ?? "NONE",
    })),
  };
}
