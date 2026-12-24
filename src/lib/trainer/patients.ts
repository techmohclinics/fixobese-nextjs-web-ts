import { z } from "zod";
import type { PlanStatus } from "./today";

export const PLAN_FILTERS = [
  "all",
  "active",
  "ending_soon",
  "finished",
  "no_plan",
] as const;
export type PlanFilter = (typeof PLAN_FILTERS)[number];

const int = z.number().int();
const erpList = z.object({
  page: int,
  page_size: int,
  total: int.nonnegative(),
  rows: z.array(
    z.object({
      patient: z.string(),
      patient_name: z.string().nullable(),
      age: int.nullable(),
      sex: z.string().nullable(),
      clinic: z.string().nullable(),
      plan: z
        .object({
          plan: z.string(),
          plan_name: z.string().nullable(),
          start_date: z.string(),
          end_date: z.string(),
          week: int,
          weeks: int,
        })
        .nullable(),
      status: z.string(),
      days_left: int.nullable(),
      last_7_days: z.object({
        percent: int.nullable(),
        days: z.array(
          z.object({
            date: z.string(),
            percent: int.nullable(),
            rest: z.boolean(),
          }),
        ),
      }),
      last_activity: z.string().nullable(),
      has_draft: z.boolean(),
      can_create_plan: z.boolean(),
    }),
  ),
});

export type DayBar = { date: string; percent: number | null; rest: boolean };
export type TrainerPatientRow = {
  patientId: string;
  name: string | null;
  age: number | null;
  sex: string | null;
  plan: {
    name: string | null;
    startDate: string;
    endDate: string;
    week: number;
    weeks: number;
  } | null;
  status: PlanStatus;
  last7: { percent: number | null; days: DayBar[] };
  /** Clinic time as the ERP gives it, without a zone: shown as it is, never converted. */
  lastActivity: string | null;
  hasDraft: boolean;
  canCreatePlan: boolean;
};
export type TrainerPatientList = {
  page: number;
  pageSize: number;
  total: number;
  rows: TrainerPatientRow[];
};

const STATUS: Record<string, PlanStatus> = {
  Active: "ACTIVE",
  "Ending soon": "ENDING_SOON",
  Finished: "FINISHED",
};

/** `portal.trainer.trainer_patients`: the ERP picks the patients, the plan, the week and the 7-day percentages. */
export function mapTrainerPatients(input: unknown): TrainerPatientList {
  const d = erpList.parse(input);
  return {
    page: d.page,
    pageSize: d.page_size,
    total: d.total,
    rows: d.rows.map((r) => ({
      patientId: r.patient,
      name: r.patient_name,
      age: r.age,
      sex: r.sex,
      plan: r.plan && {
        name: r.plan.plan_name,
        startDate: r.plan.start_date,
        endDate: r.plan.end_date,
        week: r.plan.week,
        weeks: r.plan.weeks,
      },
      status: STATUS[r.status] ?? "NONE",
      last7: r.last_7_days,
      lastActivity: r.last_activity,
      hasDraft: r.has_draft,
      canCreatePlan: r.can_create_plan,
    })),
  };
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** '6 Oct' from `2026-10-06`. */
export function shortDate(iso: string) {
  const [, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

/** 'Tue' for `2026-10-06` (a calendar date, no time zone involved). */
export function weekdayOf(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

/** '29 Oct, 11:20 AM' from the ERP's clinic time `2026-10-29T11:20:10.5`, read as written. */
export function formatSiteTime(value: string) {
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})/.exec(value);
  if (!m) return null;
  const hour = Number(m[2]);
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return {
    date: shortDate(m[1]),
    time: `${h12}:${m[3]} ${hour < 12 ? "AM" : "PM"}`,
  };
}

export type BarState = "DONE" | "PARTLY" | "NOT_DONE" | "REST";
/** A planned day is done at 100 %, partly done in between and not done at 0 %; a day with nothing planned is a rest day. */
export function barState(day: DayBar): BarState {
  if (day.rest || day.percent === null) return "REST";
  if (day.percent >= 100) return "DONE";
  return day.percent > 0 ? "PARTLY" : "NOT_DONE";
}
