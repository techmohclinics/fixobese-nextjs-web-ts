import { z } from "zod";

export const MAX_PERIODS_PER_DAY = 10;

const time = z.string().transform((v) => v.slice(0, 5));
const erp = z.object({
  staff: z.string(),
  staff_name: z.string(),
  week_start: z.string(),
  week_end: z.string(),
  today: z.string(),
  version: z.string(),
  clinics: z.array(z.string()),
  days: z.array(
    z.object({
      date: z.string(),
      editable: z.boolean(),
      periods: z.array(
        z.object({
          clinic: z.string().nullable(),
          from_time: time,
          to_time: time,
        }),
      ),
    }),
  ),
});

export type Period = { clinic: string; from: string; to: string };
export type AvailabilityDay = {
  date: string;
  editable: boolean;
  periods: Period[];
};
export type Week = {
  staffName: string;
  weekStart: string;
  weekEnd: string;
  today: string;
  version: string;
  clinics: string[];
  days: AvailabilityDay[];
};

/** `portal.trainer_availability.my_availability` / `save_my_availability`: the trainer's own week, times as HH:MM. */
export const mapWeek = (data: unknown): Week => {
  const d = erp.parse(data);
  return {
    staffName: d.staff_name,
    weekStart: d.week_start,
    weekEnd: d.week_end,
    today: d.today,
    version: d.version,
    clinics: d.clinics,
    days: d.days.map((x) => ({
      date: x.date,
      editable: x.editable,
      periods: x.periods.map((p) => ({
        clinic: p.clinic ?? "",
        from: p.from_time,
        to: p.to_time,
      })),
    })),
  };
};

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const weekQuery = z.object({
  weekOf: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});
export const saveInput = z.object({
  weekOf: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  version: z.string().min(1).max(64),
  days: z
    .array(
      z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        periods: z
          .array(
            z.object({
              clinic: z.string().min(1).max(140),
              from: hhmm,
              to: hhmm,
            }),
          )
          .max(MAX_PERIODS_PER_DAY),
      }),
    )
    .max(7),
});

export type PeriodProblem = "clinic" | "time" | "end" | "overlap";
/** The ERP's day rules, checked first: a clinic, both times, the end after the start, and no overlap (touching is fine). One problem per period, by position. */
export function checkPeriods(periods: Period[]): Record<number, PeriodProblem> {
  const out: Record<number, PeriodProblem> = {};
  periods.forEach((p, i) => {
    if (!p.clinic) out[i] = "clinic";
    else if (!/^\d{2}:\d{2}$/.test(p.from) || !/^\d{2}:\d{2}$/.test(p.to))
      out[i] = "time";
    else if (p.to <= p.from) out[i] = "end";
  });
  const checked = periods.map((_, i) => !out[i]);
  periods.forEach((p, i) => {
    if (!checked[i]) return;
    for (let j = i + 1; j < periods.length; j++) {
      const q = periods[j];
      if (checked[j] && p.from < q.to && q.from < p.to) {
        out[i] = "overlap";
        out[j] = "overlap";
      }
    }
  });
  return out;
}
