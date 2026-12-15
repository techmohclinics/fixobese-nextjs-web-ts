import { z } from "zod";

const medication = z.object({
  id: z.string(),
  medication: z.string(),
  active: z.boolean(),
  dosage_form: z.string(),
  strengths: z.array(z.string()),
  default_dosage: z.string().nullable(),
  default_duration: z.string().nullable(),
  when_to_take: z.string().nullable(),
});

export const mastersSchema = z.object({
  medications: z.object({ medications: z.array(medication) }),
  dosageForms: z.object({
    dosage_forms: z.array(z.object({ dosage_form: z.string() })),
  }),
  dosages: z.object({
    dosages: z.array(z.object({ dosage: z.string(), weekly: z.boolean() })),
  }),
  durations: z.object({ durations: z.array(z.object({ id: z.string() })) }),
  options: z.object({ when_to_take: z.array(z.string()) }),
});

export type PrescribeMasters = {
  /** Active medications only (inactive cannot be prescribed). */
  medications: {
    name: string;
    dosageForm: string;
    strengths: string[];
    defaultDosage: string | null;
    defaultDuration: string | null;
    whenToTake: string | null;
  }[];
  dosageForms: string[];
  dosages: { name: string; weekly: boolean }[];
  durations: string[];
  whenToTake: string[];
};

export function mapMasters(input: unknown): PrescribeMasters {
  const m = mastersSchema.parse(input);
  return {
    medications: m.medications.medications
      .filter((x) => x.active)
      .map((x) => ({
        name: x.medication,
        dosageForm: x.dosage_form,
        strengths: x.strengths,
        defaultDosage: x.default_dosage,
        defaultDuration: x.default_duration,
        whenToTake: x.when_to_take,
      })),
    dosageForms: m.dosageForms.dosage_forms.map((x) => x.dosage_form),
    dosages: m.dosages.dosages.map((x) => ({
      name: x.dosage,
      weekly: x.weekly,
    })),
    durations: m.durations.durations.map((x) => x.id),
    whenToTake: m.options.when_to_take,
  };
}
