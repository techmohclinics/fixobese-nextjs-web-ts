import { z } from "zod";

export const PERIODS = ["Hour", "Day", "Week", "Month"] as const;

export type DurationRow = {
  id: string;
  number: number;
  period: string;
  modified: string;
  updated: string;
};

const listSchema = z.object({
  durations: z.array(
    z.object({
      id: z.string(),
      number: z.number(),
      period: z.string(),
      modified: z.string(),
      updated: z.string(),
    }),
  ),
});

export const mapDurations = (data: unknown): DurationRow[] =>
  listSchema.parse(data).durations;

export const mapDuration = (raw: unknown): DurationRow =>
  mapDurations({ durations: [raw] })[0];

/** A duration is added only; the ERP names it "<number> <period>". */
export const addDurationSchema = z.object({
  number: z.number().int().min(1).max(10000),
  period: z.enum(PERIODS),
});

/** The form's check: whole number from 1 to 10000 (typed text, so '1.5' and 'abc' fail). */
export const parseNumber = (text: string) =>
  /^\d{1,5}$/.test(text.trim()) && Number(text) >= 1 && Number(text) <= 10000
    ? Number(text)
    : null;
