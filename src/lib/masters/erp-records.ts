import { z } from "zod";

/** Medications, dosages and lab tests (END-005 to END-007): list rows, options and save bodies. */

const base = { id: z.string(), modified: z.string(), updated: z.string() };

export const medicationSchema = z.object({
  ...base,
  medication: z.string(),
  generic_name: z.string(),
  dosage_form: z.string(),
  strengths: z.array(z.string()),
  default_dosage: z.string().nullable(),
  default_duration: z.string().nullable(),
  app_label: z.string().nullable(),
  when_to_take: z.string().nullable(),
  active: z.boolean(),
});
export type MedicationRow = {
  id: string;
  name: string;
  genericName: string;
  dosageForm: string;
  strengths: string[];
  defaultDosage: string | null;
  defaultDuration: string | null;
  appLabel: string | null;
  whenToTake: string | null;
  active: boolean;
  modified: string;
  updated: string;
};
export const mapMedications = (data: unknown): MedicationRow[] =>
  z
    .object({ medications: z.array(medicationSchema) })
    .parse(data)
    .medications.map((m) => ({
      id: m.id,
      name: m.medication,
      genericName: m.generic_name,
      dosageForm: m.dosage_form,
      strengths: m.strengths,
      defaultDosage: m.default_dosage,
      defaultDuration: m.default_duration,
      appLabel: m.app_label,
      whenToTake: m.when_to_take,
      active: m.active,
      modified: m.modified,
      updated: m.updated,
    }));

export const WHEN_TO_TAKE = [
  "After food",
  "Before food",
  "With food",
  "Empty stomach",
  "At bedtime",
  "Any time",
] as const;

export const medicationInput = z.object({
  id: z.string().min(1).max(140).nullish(),
  modified: z.string().max(40).nullish(),
  name: z.string().trim().min(1).max(100),
  genericName: z.string().trim().max(140).nullish(),
  dosageForm: z.string().trim().min(1).max(140),
  strengths: z.string().min(1).max(1000),
  defaultDosage: z.string().max(140).nullish(),
  defaultDuration: z.string().max(140).nullish(),
  appLabel: z.string().trim().max(30).nullish(),
  whenToTake: z.enum(WHEN_TO_TAKE),
  active: z.boolean(),
});
export const toMedicationBody = (i: z.infer<typeof medicationInput>) => ({
  ...(i.id ? { id: i.id, modified: i.modified ?? null } : {}),
  medication: i.name,
  generic_name: i.genericName || null,
  dosage_form: i.dosageForm,
  strengths: i.strengths,
  default_dosage: i.defaultDosage || null,
  default_duration: i.defaultDuration || null,
  app_label: i.appLabel || null,
  when_to_take: i.whenToTake,
  active: i.active,
});

export type DosageRow = {
  id: string;
  name: string;
  appLabel: string | null;
  weekly: boolean;
  perDay: number;
  times: { strength: number; time: string; slot: string | null }[];
  modified: string;
  updated: string;
};
export const mapDosages = (data: unknown): DosageRow[] =>
  z
    .object({
      dosages: z.array(
        z.object({
          ...base,
          dosage: z.string(),
          app_label: z.string().nullable(),
          weekly: z.boolean(),
          per_day: z.number(),
          times: z.array(
            z.object({
              strength: z.number(),
              time: z.string().nullable(),
              slot: z.string().nullable(),
            }),
          ),
        }),
      ),
    })
    .parse(data)
    .dosages.map((d) => ({
      id: d.id,
      name: d.dosage,
      appLabel: d.app_label,
      weekly: d.weekly,
      perDay: d.per_day,
      times: d.times.map((t) => ({
        strength: t.strength,
        time: (t.time ?? "").slice(0, 5),
        slot: t.slot,
      })),
      modified: d.modified,
      updated: d.updated,
    }));

export const dosageInput = z.object({
  id: z.string().min(1).max(140).nullish(),
  modified: z.string().max(40).nullish(),
  name: z.string().trim().min(1).max(140),
  appLabel: z.string().trim().min(1).max(30),
  weekly: z.boolean(),
  times: z
    .array(
      z.object({
        strength: z.number().gt(0).max(1000),
        time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
      }),
    )
    .min(1)
    .max(24),
});
export const toDosageBody = (i: z.infer<typeof dosageInput>) => ({
  ...(i.id ? { id: i.id, modified: i.modified ?? null } : {}),
  dosage: i.name,
  app_label: i.appLabel,
  weekly: i.weekly,
  times: i.times,
});

export type LabTestRow = {
  id: string;
  name: string;
  unit: string;
  normalRange: string | null;
  oasisField: string | null;
  active: boolean;
  modified: string;
  updated: string;
};
export const mapLabTests = (data: unknown): LabTestRow[] =>
  z
    .object({
      lab_tests: z.array(
        z.object({
          ...base,
          lab_test: z.string(),
          unit: z.string(),
          normal_range: z.string().nullable(),
          oasis_field: z.string().nullable(),
          active: z.boolean(),
        }),
      ),
    })
    .parse(data)
    .lab_tests.map((t) => ({
      id: t.id,
      name: t.lab_test,
      unit: t.unit,
      normalRange: t.normal_range,
      oasisField: t.oasis_field,
      active: t.active,
      modified: t.modified,
      updated: t.updated,
    }));

export const labTestInput = z.object({
  id: z.string().min(1).max(140).nullish(),
  modified: z.string().max(40).nullish(),
  name: z.string().trim().min(1).max(140),
  unit: z.string().trim().min(1).max(140),
  normalRange: z.string().trim().max(140).nullish(),
  oasisField: z.string().max(140).nullish(),
  active: z.boolean(),
});
export const toLabTestBody = (i: z.infer<typeof labTestInput>) => ({
  ...(i.id ? { id: i.id, modified: i.modified ?? null } : {}),
  lab_test: i.name,
  unit: i.unit,
  normal_range: i.normalRange || null,
  oasis_field: i.oasisField || null,
  active: i.active,
});

export const optionsSchema = z.object({
  oasis_fields: z.array(z.string()),
  units: z.array(z.string()),
});
