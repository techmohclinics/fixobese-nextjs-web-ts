import { z } from "zod";
import type { ConsultantRole, Sex } from "./identity";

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
export type PatientOverview = {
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
  return { header: mapPatientHeader(parsed), careTeam, visits };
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
