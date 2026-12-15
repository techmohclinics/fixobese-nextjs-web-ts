import { z } from "zod";
import type { ConsultantRole, Sex } from "./identity";
import type { OnboardingStatus } from "./onboarding";
import { bandFor, type Band } from "./score";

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
};

const SEX: Record<string, Sex> = { Female: "F", Male: "M", F: "F", M: "M" };

/** `portal.patient.overview` header. Cards are mapped by their own tasks; a null card is never drawn. */
const overviewSchema = z.object({
  header: z.object({
    id: z.string(),
    full_name: z.string(),
    sex: z.string().nullable().optional(),
    age: z.number().int().nonnegative().nullable().optional(),
    clinic: z
      .object({ id: z.string(), name: z.string() })
      .nullable()
      .optional(),
    is_active: z.boolean(),
    onboarding: z.unknown().optional(),
  }),
  care_team: z
    .record(z.string(), z.array(z.object({ name: z.string() })))
    .nullish(),
  assessment: z
    .object({
      status: z.string(),
      sections_done: z.number().int(),
      submitted_at: z.string().nullable(),
      score: z.number().nullable(),
      band: z.string().nullable(),
      domains: z
        .array(
          z.object({
            number: z.number().int(),
            points: z.number().nullable(),
            max: z.number().nullable(),
            percent: z.number().nullable(),
          }),
        )
        .nullable(),
    })
    .nullish(),
  values: z
    .object({
      months: z.array(z.string()),
      labs: z.array(
        z.object({
          lab_test: z.string(),
          label: z.string(),
          unit: z.string().nullish(),
          values: z.record(z.string(), z.number().nullable()),
        }),
      ),
      body: z.array(
        z.object({
          type: z.string(),
          label: z.string(),
          unit: z.string().nullish(),
          values: z.record(z.string(), z.number().nullable()),
          latest: z
            .object({
              value: z.number(),
              measured_on: z.string(),
              source: z.string(),
            })
            .nullable(),
        }),
      ),
    })
    .nullish(),
  records: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        source: z.string(),
        uploaded_by: z.string().nullish(),
        uploaded_at: z.string(),
      }),
    )
    .nullish(),
  upcoming_visits: z
    .array(
      z.object({
        appointment: z.string(),
        starts_at: z.string(),
        consultant_role: z.string().nullish(),
        mode: z.string().nullish(),
      }),
    )
    .nullish(),
});

const ROLE_BY_ERP: Record<string, ConsultantRole> = {
  Counsellor: "COUNSELLOR",
  Endocrinologist: "ENDOCRINOLOGIST",
  Dietitian: "DIETITIAN",
  "Gym Trainer": "PERSONAL_TRAINER",
  "Personal Trainer": "PERSONAL_TRAINER",
};

export type PatientHeader = {
  id: string;
  name: string;
  sex: Sex | null;
  age: number | null;
  clinic: string | null;
  active: boolean;
};

export type CareTeam = Partial<Record<ConsultantRole, string[]>>;
export type UpcomingVisit = {
  id: string;
  startsAt: string;
  role: ConsultantRole | null;
  mode: "online" | "in_person";
};
/** `null` = the user may not see that card: it is not drawn at all. */
/** One submitted assessment, oldest first in the list. */
export type AssessmentHistoryEntry = {
  at: string;
  points: number;
  max: number;
};

export type AssessmentCard = {
  /** Empty until the ERP sends history (see fixtures/assessment-history.ts). */
  history: AssessmentHistoryEntry[];
  nextRetakeAt: string | null;
  status: OnboardingStatus;
  done: number;
  submittedAt: string | null;
  score: { percent: number; band: Band } | null;
  /** `points` and `max` are null while nothing is entered for domain 6 or 7. */
  domains: { number: number; points: number | null; max: number | null }[];
};
export type ValueRow = {
  id: string;
  label: string;
  unit: string;
  /** One per month in `months`, oldest first; null = nothing entered. */
  values: (number | null)[];
};
export type BodyRow = ValueRow & {
  type: "body_fat" | "muscle_mass";
  latest: {
    value: number;
    measuredOn: string;
    source: "clinic" | "app" | "assessment";
  } | null;
};
export type ValuesCard = {
  months: string[];
  labs: ValueRow[];
  body: BodyRow[];
};
export type RecordRow = {
  id: string;
  name: string;
  uploadedAt: string;
  /** `clinic` and `app` have fixed texts; `system` shows the prescriber name. */
  source: "app" | "clinic" | "system";
  uploadedBy: string;
};
export type PatientOverview = {
  records: RecordRow[] | null;
  values: ValuesCard | null;
  assessment: AssessmentCard | null;
  header: PatientHeader;
  careTeam: CareTeam | null;
  visits: UpcomingVisit[] | null;
};

export function mapPatientOverview(input: unknown): PatientOverview {
  const parsed = overviewSchema.parse(input);
  const careTeam = parsed.care_team
    ? Object.fromEntries(
        Object.entries(parsed.care_team).flatMap(([erpRole, people]) => {
          const role = ROLE_BY_ERP[erpRole];
          return role ? [[role, people.map((p) => p.name)]] : [];
        }),
      )
    : null;
  const visits = parsed.upcoming_visits
    ? parsed.upcoming_visits.map((v) => ({
        id: v.appointment,
        startsAt: v.starts_at,
        role: v.consultant_role
          ? (ROLE_BY_ERP[v.consultant_role] ?? null)
          : null,
        mode: /online/i.test(v.mode ?? "")
          ? ("online" as const)
          : ("in_person" as const),
      }))
    : null;
  const a = parsed.assessment;
  const assessment: AssessmentCard | null = a
    ? {
        history: [],
        nextRetakeAt: null,
        status: ONBOARDING[a.status] ?? "AWAITING_PATIENT",
        done: a.sections_done,
        submittedAt: a.submitted_at,
        score:
          a.score === null
            ? null
            : {
                percent: a.score,
                band:
                  (a.band && BAND_BY_NAME[a.band.toLowerCase()]) ||
                  bandFor(a.score),
              },
        domains: (a.domains ?? []).map((d) => ({
          number: d.number,
          points: d.points,
          max: d.max,
        })),
      }
    : null;
  const v = parsed.values;
  const values: ValuesCard | null = v
    ? {
        months: v.months,
        labs: v.labs.map((l) => ({
          id: l.lab_test,
          label: l.label,
          unit: l.unit ?? "",
          values: v.months.map((m) => l.values[m] ?? null),
        })),
        body: v.body.map((b) => ({
          id: b.type,
          type: b.type === "muscle_mass" ? "muscle_mass" : "body_fat",
          label: b.label,
          unit: b.unit ?? "%",
          values: v.months.map((m) => b.values[m] ?? null),
          latest: b.latest
            ? {
                value: b.latest.value,
                measuredOn: b.latest.measured_on,
                source:
                  b.latest.source === "app" || b.latest.source === "assessment"
                    ? b.latest.source
                    : "clinic",
              }
            : null,
        })),
      }
    : null;
  return {
    header: mapPatientHeader(parsed),
    careTeam,
    visits,
    assessment,
    values,
    records: parsed.records
      ? parsed.records
          .map((r) => ({
            id: r.id,
            name: r.name,
            uploadedAt: r.uploaded_at,
            source: (r.source === "app" || r.source === "system"
              ? r.source
              : "clinic") as RecordRow["source"],
            uploadedBy: r.uploaded_by ?? "",
          }))
          .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
      : null,
  };
}

export function mapPatientHeader(input: unknown): PatientHeader {
  const { header } = overviewSchema.parse(input);
  return {
    id: header.id,
    name: header.full_name,
    sex: header.sex ? (SEX[header.sex] ?? null) : null,
    age: header.age ?? null,
    clinic: header.clinic?.name ?? null,
    active: header.is_active,
  };
}
