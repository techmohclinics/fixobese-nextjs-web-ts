import { z } from "zod";

const trainerSchema = z.object({
  trainer: z.string(),
  name: z.string(),
  clinic: z.string().nullable(),
  effective_from: z.string().nullable(),
  ended_on: z.string().nullable(),
});
export type PatientTrainerRow = {
  id: string;
  name: string;
  effectiveFrom: string | null;
};
export type PatientTrainer = {
  current: PatientTrainerRow | null;
  upcoming: PatientTrainerRow | null;
};
const toRow = (t: z.infer<typeof trainerSchema>): PatientTrainerRow => ({
  id: t.trainer,
  name: t.name,
  effectiveFrom: t.effective_from,
});
/** `portal.activity.trainer`: the trainer in force today and a later change (the history is not used here). */
export const mapPatientTrainer = (data: unknown): PatientTrainer => {
  const d = z
    .object({
      current: trainerSchema.nullable(),
      upcoming: trainerSchema.nullable(),
    })
    .parse(data);
  return {
    current: d.current ? toRow(d.current) : null,
    upcoming: d.upcoming ? toRow(d.upcoming) : null,
  };
};
