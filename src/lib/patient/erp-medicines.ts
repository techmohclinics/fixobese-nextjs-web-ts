import { z } from "zod";

const summarySchema = z.object({
  can_prescribe: z.boolean(),
  ongoing: z.array(z.string()),
  ending_soon: z.array(z.object({ name: z.string(), end: z.string() })),
  last_prescription: z
    .object({
      prescription: z.string(),
      rx_number: z.string().nullable(),
      file_name: z.string().nullable(),
      issued_on: z.string(),
      prescriber: z.string().nullable(),
    })
    .nullable(),
  next_dose: z.object({ summary: z.string(), text: z.string() }).nullable(),
});

export type MedicineSummary = {
  canPrescribe: boolean;
  ongoing: string[];
  endingSoon: { name: string; end: string }[];
  lastPrescription: {
    id: string;
    rxNumber: string | null;
    fileName: string | null;
    issuedOn: string;
    prescriber: string | null;
  } | null;
  /** The ERP's own text, without the "Next dose" prefix. */
  nextDose: string | null;
};

export function mapMedicineSummary(input: unknown): MedicineSummary {
  const s = summarySchema.parse(input);
  return {
    canPrescribe: s.can_prescribe,
    ongoing: s.ongoing,
    endingSoon: s.ending_soon,
    lastPrescription: s.last_prescription && {
      id: s.last_prescription.prescription,
      rxNumber: s.last_prescription.rx_number,
      fileName: s.last_prescription.file_name,
      issuedOn: s.last_prescription.issued_on,
      prescriber: s.last_prescription.prescriber,
    },
    nextDose: s.next_dose?.summary ?? null,
  };
}

const scheduleSchema = z.object({
  day: z.string(),
  empty: z.string().nullable(),
  groups: z.array(
    z.object({
      heading: z.string(),
      window: z.string(),
      doses: z.array(
        z.object({
          name: z.string(),
          strength: z.string().nullable(),
          frequency: z.string().nullable(),
          form: z.string().nullable(),
        }),
      ),
    }),
  ),
});

export type MedicineSchedule = {
  day: string;
  groups: {
    heading: string;
    window: string;
    doses: {
      name: string;
      strength: string | null;
      frequency: string | null;
      form: string | null;
    }[];
  }[];
};

export function mapMedicineSchedule(input: unknown): MedicineSchedule {
  const s = scheduleSchema.parse(input);
  return {
    day: s.day,
    groups: s.groups.filter((g) => g.doses.length > 0),
  };
}

export const DATE_PARAM = /^\d{4}-\d{2}-\d{2}$/;
