import { z } from "zod";
import type { Sex } from "./identity";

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
});

export type PatientHeader = {
  id: string;
  name: string;
  sex: Sex | null;
  age: number | null;
  clinic: string | null;
  active: boolean;
};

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
