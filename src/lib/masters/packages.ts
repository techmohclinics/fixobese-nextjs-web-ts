import { z } from "zod";
import { serviceKey } from "@/lib/service-key";

export const PACKAGE_SERVICES = [
  "endocrinologist",
  "dietitian",
  "gym_trainer",
] as const;
export type PackageService = (typeof PACKAGE_SERVICES)[number];

const clinicRef = z.object({ id: z.string(), name: z.string() });
const included = z.object({
  service: z.string(),
  label: z.string(),
  sessions: z.number(),
  free_trials: z.number(),
});
const packageSchema = z.object({
  id: z.string(),
  package_name: z.string(),
  months: z.number(),
  active: z.boolean(),
  can_edit: z.boolean(),
  clinics: z.array(clinicRef),
  other_clinics: z.number(),
  services: z.array(included),
  modified: z.string(),
  updated: z.string(),
});
const optionsSchema = z.object({
  clinics: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      services: z.array(z.string()),
    }),
  ),
  services: z.array(z.object({ service: z.string(), label: z.string() })),
});

export type PackageRow = {
  id: string;
  name: string;
  months: number;
  active: boolean;
  /** False when the package also belongs to clinics the user does not manage. */
  canEdit: boolean;
  clinics: { id: string; name: string }[];
  otherClinics: number;
  services: {
    service: string;
    label: string;
    sessions: number;
    freeTrials: number;
  }[];
  modified: string;
  updated: string;
};
export type PackageOptions = {
  clinics: { id: string; name: string; services: string[] }[];
  services: { service: string; label: string }[];
};

const mapOne = (p: z.infer<typeof packageSchema>): PackageRow => ({
  id: p.id,
  name: p.package_name,
  months: p.months,
  active: p.active,
  canEdit: p.can_edit,
  clinics: p.clinics,
  otherClinics: p.other_clinics,
  services: p.services.map((s) => ({
    service: serviceKey(s.service),
    label: s.label,
    sessions: s.sessions,
    freeTrials: s.free_trials,
  })),
  modified: p.modified,
  updated: p.updated,
});

export const mapPackages = (data: unknown): PackageRow[] =>
  z
    .object({ packages: z.array(packageSchema) })
    .parse(data)
    .packages.map(mapOne);
export const mapPackage = (data: unknown): PackageRow =>
  mapOne(packageSchema.parse(data));
export const mapPackageOptions = (data: unknown): PackageOptions => {
  const o = optionsSchema.parse(data);
  return {
    clinics: o.clinics.map((c) => ({
      ...c,
      services: c.services.map(serviceKey),
    })),
    services: o.services.map((s) => ({ ...s, service: serviceKey(s.service) })),
  };
};

export const packageInput = z.object({
  id: z.string().min(1).max(140).nullish(),
  modified: z.string().max(60).nullish(),
  name: z.string().trim().min(1).max(60),
  months: z.number().int().min(1).max(24),
  clinics: z.array(z.string().min(1).max(140)).min(1).max(200),
  services: z
    .array(
      z.object({
        service: z.enum(PACKAGE_SERVICES),
        sessions: z.number().int().min(0).max(50),
        freeTrials: z.number().int().min(0).max(3),
      }),
    )
    .max(3),
  active: z.boolean(),
});
export const toPackageBody = (i: z.infer<typeof packageInput>) => ({
  ...(i.id ? { id: i.id, modified: i.modified ?? null } : {}),
  package_name: i.name,
  months: i.months,
  clinics: i.clinics,
  services: i.services.map((s) => ({
    service: s.service,
    sessions: s.sessions,
    free_trials: s.freeTrials,
  })),
  active: i.active,
});
