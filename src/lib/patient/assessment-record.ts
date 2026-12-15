import { z } from "zod";
import type { OnboardingStatus } from "@/lib/patient/onboarding";

const erpQuestions = z.object({
  version: z.number(),
  sections: z.array(
    z.object({
      number: z.number().int(),
      name: z.string(),
      domain: z.string(),
      questions: z.array(
        z.object({
          code: z.string(),
          label: z.string(),
          kind: z.enum(["number", "single", "multiple", "rating"]),
          unit: z.string().nullable(),
          units: z.array(z.string()),
          low: z.number().nullable(),
          high: z.number().nullable(),
          female_only: z.array(z.string()),
          options: z.array(z.object({ code: z.string(), label: z.string() })),
        }),
      ),
      labs: z.array(
        z.object({
          code: z.string(),
          label: z.string().nullable(),
          unit: z.string().nullable(),
          normal_range: z.string().nullable(),
          active: z.boolean(),
        }),
      ),
    }),
  ),
});

const erpRecord = z.object({
  patient: z.string(),
  patient_name: z.string(),
  status: z.enum([
    "Awaiting patient",
    "Skipped by patient",
    "Pending clinic",
    "Onboarding complete",
  ]),
  sections_done: z.number().int(),
  sex: z.string().nullable(),
  answers: z.record(z.string(), z.unknown()),
  answers_modified: z.string().nullable(),
  complete: z.record(z.string(), z.boolean()),
  sections: z.record(z.string(), z.string()).optional(),
  badges: z.record(
    z.string(),
    z
      .object({
        at: z.string(),
        by_name: z.string().nullable(),
        source: z.enum(["Patient", "Clinic"]),
      })
      .nullable(),
  ),
  labs: z.record(
    z.string(),
    z.object({ value: z.number(), measured_on: z.string() }).nullable(),
  ),
  derived: z
    .object({
      bmi: z.number().nullable(),
      homa_ir: z.number().nullable(),
      smi: z.number().nullable(),
      waist_to_height: z.number().nullable(),
    })
    .optional(),
  score: z
    .object({
      percent: z.number(),
      points: z.number(),
      max: z.number(),
      band: z.string(),
      provisional: z.boolean(),
      domains: z
        .array(
          z.object({
            number: z.number(),
            label: z.string(),
            points: z.number().nullable(),
            max: z.number().nullable(),
            percent: z.number().nullable(),
          }),
        )
        .default([]),
      flags: z
        .array(z.object({ code: z.string(), label: z.string() }))
        .default([]),
    })
    .nullable(),
});

export type AssessmentQuestion = {
  code: string;
  label: string;
  kind: "number" | "single" | "multiple" | "rating";
  unit: string | null;
  units: string[];
  low: number | null;
  high: number | null;
  femaleOnly: string[];
  options: { code: string; label: string }[];
};
export type AssessmentSection = {
  number: number;
  name: string;
  domain: string;
  questions: AssessmentQuestion[];
  labs: {
    code: string;
    label: string | null;
    unit: string | null;
    normalRange: string | null;
    active: boolean;
  }[];
};
export type SectionBadge = {
  source: "patient" | "clinic";
  at: string;
  by: string | null;
};
export type AssessmentRecord = {
  patientId: string;
  patientName: string;
  status: OnboardingStatus;
  done: number;
  sex: string | null;
  sections: AssessmentSection[];
  /** Section number -> green dot. */
  complete: Record<number, boolean>;
  badges: Record<number, SectionBadge | null>;
  answers: Record<string, unknown>;
  labs: Record<string, { value: number; measuredOn: string } | null>;
  /** Worked out by the ERP from the answers (SMI from height, HOMA-IR from glucose and insulin). */
  derived: {
    bmi: number | null;
    smi: number | null;
    homaIr: number | null;
    waistToHeight: number | null;
  };
  /** Send back exactly as received with the next save (never parse it). */
  expectedModified: string | null;
  score: {
    percent: number;
    points: number;
    max: number;
    band: string;
    provisional: boolean;
    domains: {
      number: number;
      label: string;
      points: number | null;
      max: number | null;
      percent: number | null;
    }[];
    flags: { code: string; label: string }[];
  } | null;
};

const STATUS: Record<string, OnboardingStatus> = {
  "Awaiting patient": "AWAITING_PATIENT",
  "Skipped by patient": "SKIPPED_BY_PATIENT",
  "Pending clinic": "PENDING_CLINIC",
  "Onboarding complete": "COMPLETE",
};

const byNumber = <T>(source: Record<string, T>) =>
  Object.fromEntries(
    Object.entries(source).map(([k, v]) => [Number(k), v]),
  ) as Record<number, T>;

/** The part of an ERP record (from `get` or `save`) that changes after a save. */
export type RecordState = Omit<AssessmentRecord, "sections">;

export function mapRecordState(recordInput: unknown): RecordState {
  const r = erpRecord.parse(recordInput);
  return {
    patientId: r.patient,
    patientName: r.patient_name,
    status: STATUS[r.status],
    done: r.sections_done,
    sex: r.sex,
    complete: byNumber(r.complete),
    badges: byNumber(
      Object.fromEntries(
        Object.entries(r.badges).map(([k, b]) => [
          k,
          b
            ? {
                source: b.source === "Clinic" ? "clinic" : "patient",
                at: b.at,
                by: b.by_name,
              }
            : null,
        ]),
      ),
    ) as Record<number, SectionBadge | null>,
    answers: r.answers,
    labs: Object.fromEntries(
      Object.entries(r.labs).map(([k, v]) => [
        k,
        v ? { value: v.value, measuredOn: v.measured_on } : null,
      ]),
    ),
    derived: {
      bmi: r.derived?.bmi ?? null,
      smi: r.derived?.smi ?? null,
      homaIr: r.derived?.homa_ir ?? null,
      waistToHeight: r.derived?.waist_to_height ?? null,
    },
    expectedModified: r.answers_modified,
    score: r.score,
  };
}

/** Joins `portal.assessment.questions` and `portal.assessment.get` into what the page needs. */
export function mapAssessmentRecord(
  questionsInput: unknown,
  recordInput: unknown,
): AssessmentRecord {
  const q = erpQuestions.parse(questionsInput);
  return {
    ...mapRecordState(recordInput),
    sections: q.sections
      .map((s) => ({
        number: s.number,
        name: s.name,
        domain: s.domain,
        questions: s.questions.map((x) => ({
          code: x.code,
          label: x.label,
          kind: x.kind,
          unit: x.unit,
          units: x.units,
          low: x.low,
          high: x.high,
          femaleOnly: x.female_only,
          options: x.options,
        })),
        labs: s.labs.map((l) => ({
          code: l.code,
          label: l.label,
          unit: l.unit,
          normalRange: l.normal_range,
          active: l.active,
        })),
      }))
      .sort((a, b) => a.number - b.number),
  };
}

/** A stored answer as text, or null when there is none ("not answered"). */
export function answerText(
  question: AssessmentQuestion,
  answer: unknown,
): string | null {
  if (answer === null || answer === undefined) return null;
  const label = (code: unknown) =>
    question.options.find((o) => o.code === code)?.label ?? String(code);
  if (question.kind === "multiple")
    return Array.isArray(answer) ? answer.map(label).join(", ") : null;
  if (question.kind === "single") return label(answer);
  if (typeof answer === "number")
    return question.unit ? `${answer} ${question.unit}` : String(answer);
  if (typeof answer === "object") {
    // A number sent with a unit: { value, unit }.
    const a = answer as { value?: unknown; unit?: unknown };
    if (typeof a.value === "number")
      return `${a.value}${typeof a.unit === "string" ? ` ${a.unit}` : ""}`;
    return null;
  }
  return String(answer);
}

/**
 * Helper lines the FRD gives to some questions. The ERP sends no helper text, so they are
 * found by the question's label (the ERP uses the FRD wording); a renamed question just loses
 * its helper. Keys are lower case.
 */
export const QUESTION_HELPER: Record<string, string> = {
  "mobility & physical capacity": "ADMIN_OASIS_MOBILITY_HELPER",
  "specific eating patterns": "ADMIN_OASIS_EATING_PATTERNS_HELPER",
  "have you experienced weight-related discrimination or stigma?":
    "ADMIN_OASIS_STIGMA_HELPER",
  "current weight": "ADMIN_OASIS_WEIGHT_HELPER",
  waist: "ADMIN_OASIS_WAIST_HELPER",
};

/** Questions whose 1-5 rating has captions at its two ends. */
export const RATING_ENDS: Record<string, [string, string]> = {
  "overall quality of life right now": [
    "ADMIN_OASIS_QOL_OVERALL_LOW",
    "ADMIN_OASIS_QOL_OVERALL_HIGH",
  ],
  "how confident are you in achieving your weight goals?": [
    "ADMIN_OASIS_CONFIDENCE_LOW",
    "ADMIN_OASIS_CONFIDENCE_HIGH",
  ],
};
