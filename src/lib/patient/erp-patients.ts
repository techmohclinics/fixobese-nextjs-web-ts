import { z } from "zod";
import type { OnboardingStatus } from "./onboarding";
import { bandFor, type Band } from "./score";

/** Chips of the patient list as the ERP spells them. */
export const PATIENT_CHIPS = [
  "all",
  "pending",
  "complete",
  "active",
  "inactive",
  "flagged",
] as const;
export type PatientChip = (typeof PATIENT_CHIPS)[number];
/** The Activity plan filter (ADM-087), spelt as the ERP takes it. */
export const ACTIVITY_PLAN_FILTERS = [
  "all",
  "active",
  "ending_soon",
  "finished",
  "no_plan",
  "no_trainer",
] as const;
export type ActivityPlanFilter = (typeof ACTIVITY_PLAN_FILTERS)[number];
const PLAN_STATUS = {
  Active: "active",
  "Ending soon": "ending_soon",
  Finished: "finished",
  "No plan": "no_plan",
} as const;
export const PATIENT_PAGE_SIZES = [20, 100, 500, 2500] as const;

const ONBOARDING: Record<string, OnboardingStatus> = {
  "Awaiting patient": "AWAITING_PATIENT",
  "Skipped by patient": "SKIPPED_BY_PATIENT",
  "Pending clinic": "PENDING_CLINIC",
  "Onboarding complete": "COMPLETE",
};

const BAND_BY_NAME: Record<string, Band> = {
  minimal: "MINIMAL",
  low: "LOW",
  moderate: "MODERATE",
  high: "HIGH",
  "very high": "VERY_HIGH",
  very_high: "VERY_HIGH",
};

/** `portal.patient.patients` response (patient.patients in ERP-ENDPOINTS.md). Unknown fields are stripped. */
export const erpPatientListSchema = z.object({
  chip: z.string(),
  page: z.number().int(),
  page_size: z.number().int(),
  total: z.number().int().nonnegative(),
  pending: z.number().int().nonnegative(),
  rows: z.array(
    z.object({
      id: z.string(),
      full_name: z.string(),
      onboarding: z.object({
        status: z.string(),
        sections_done: z.number().int().min(0).max(5),
      }),
      score: z
        .object({ percent: z.number(), band: z.string().nullable().optional() })
        .nullable(),
      is_active: z.boolean(),
      flag: z
        .object({
          reasons: z.array(z.string()),
          since: z.string(),
          // W4 (guide v5): the days each reason has been open.
          entries: z
            .array(z.object({ reason: z.string(), days: z.number().int() }))
            .nullish(),
        })
        .nullable()
        .optional(),
      next_visit: z
        .object({ starts_at: z.string(), mode: z.string().nullable() })
        .nullable(),
      activity_plan: z
        .object({
          status: z.string(),
          days_left: z.number().int().nullable().optional(),
        })
        .nullable()
        .optional(),
    }),
  ),
});

export type PatientRow = {
  id: string;
  name: string;
  onboarding: { status: OnboardingStatus; done: number };
  score: { percent: number; band: Band } | null;
  active: boolean;
  nextVisit: { startsAt: string; mode: string | null } | null;
  /** The open wellbeing flag (reasons, and the clinic day it covers from), or null. */
  flag: {
    reasons: string[];
    since: string;
    entries: { reason: string; days: number }[] | null;
  } | null;
  /** The Activity plan column; null when the user has no `workout_plan.view`. */
  activityPlan: {
    status: Exclude<ActivityPlanFilter, "all" | "no_trainer">;
    daysLeft: number | null;
  } | null;
};
export type PatientList = {
  chip: PatientChip;
  page: number;
  pageSize: number;
  total: number;
  /** "N patients still pending": ignores chip and search. */
  pending: number;
  rows: PatientRow[];
};

/** Map the ERP list to the UI model. A status or score we do not know is a contract error, not a guess. */
export function mapPatientList(input: unknown): PatientList {
  const data = erpPatientListSchema.parse(input);
  return {
    chip: data.chip as PatientChip,
    page: data.page,
    pageSize: data.page_size,
    total: data.total,
    pending: data.pending,
    rows: data.rows.map((row) => {
      const status = ONBOARDING[row.onboarding.status];
      if (!status) throw new z.ZodError([]);
      let score: PatientRow["score"] = null;
      if (row.score) {
        const percent = Math.round(row.score.percent);
        const named = row.score.band
          ? BAND_BY_NAME[row.score.band.toLowerCase()]
          : undefined;
        score = { percent, band: named ?? bandFor(percent) };
      }
      return {
        id: row.id,
        name: row.full_name,
        onboarding: { status, done: row.onboarding.sections_done },
        score,
        active: row.is_active,
        flag: row.flag
          ? {
              reasons: row.flag.reasons,
              since: row.flag.since,
              entries: row.flag.entries ?? null,
            }
          : null,
        activityPlan: row.activity_plan
          ? {
              status:
                PLAN_STATUS[
                  row.activity_plan.status as keyof typeof PLAN_STATUS
                ] ?? "no_plan",
              daysLeft: row.activity_plan.days_left ?? null,
            }
          : null,
        nextVisit: row.next_visit
          ? { startsAt: row.next_visit.starts_at, mode: row.next_visit.mode }
          : null,
      };
    }),
  };
}

/** Query accepted from the browser. Scope (clinic, role, user) is never read from it. */
export const patientListQuerySchema = z.object({
  chip: z.enum(PATIENT_CHIPS).default("all"),
  activityPlan: z.enum(ACTIVITY_PLAN_FILTERS).default("all"),
  search: z.string().trim().max(140).default(""),
  // W12 (guide v5): last updated (default), name A to Z, soonest next visit first.
  sort: z.enum(["updated", "name", "next_visit"]).default("updated"),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .refine((n) => (PATIENT_PAGE_SIZES as readonly number[]).includes(n))
    .default(20),
});
