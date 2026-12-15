import { z } from "zod";

const cardSchema = z.object({
  can_prescribe: z.boolean(),
  medicines: z.array(
    z.object({
      name: z.string(),
      medication: z.string().optional(),
      dose: z.string(),
      issued_on: z.string().nullable(),
      prescriber: z.string().nullable(),
      status: z.string(),
      steps: z.array(z.string()),
    }),
  ),
  prescriptions: z.array(
    z.object({
      prescription: z.string(),
      rx_number: z.string().nullable(),
      file_name: z.string().nullable(),
      issued_on: z.string(),
      prescriber: z.string().nullable(),
    }),
  ),
});

export type MedicineStatus = "ONGOING" | "FINISHED" | "STOPPED";
const STATUS: Record<string, MedicineStatus> = {
  ongoing: "ONGOING",
  finished: "FINISHED",
  stopped: "STOPPED",
};

export type PrescriptionsCardData = {
  /** True only when the user may issue one; the card never calls a prescribe API. */
  canPrescribe: boolean;
  prescriptions: {
    id: string;
    rxNumber: string;
    fileName: string;
    issuedOn: string;
  }[];
  medicines: {
    name: string;
    /** The medication master name this course is for (used to match a Prescribe row). */
    medication: string;
    dose: string;
    issuedOn: string | null;
    prescriber: string | null;
    /** `null` when the ERP sends a status we do not know: no tag is shown. */
    status: MedicineStatus | null;
    steps: string[];
  }[];
};

/** `portal.medicines.card`. A prescription without a PDF has no chip (ERP rule). */
export function mapPrescriptionsCard(input: unknown): PrescriptionsCardData {
  const card = cardSchema.parse(input);
  return {
    canPrescribe: card.can_prescribe,
    prescriptions: card.prescriptions
      .filter((p) => p.rx_number && p.file_name)
      .map((p) => ({
        id: p.prescription,
        rxNumber: p.rx_number as string,
        fileName: p.file_name as string,
        issuedOn: p.issued_on,
      }))
      .sort((a, b) => b.issuedOn.localeCompare(a.issuedOn)),
    medicines: card.medicines.map((m) => ({
      name: m.name,
      medication: m.medication ?? m.name,
      dose: m.dose,
      issuedOn: m.issued_on,
      prescriber: m.prescriber,
      status: STATUS[m.status.toLowerCase()] ?? null,
      steps: m.steps,
    })),
  };
}

export const pdfLinkSchema = z.object({
  url: z.string().url(),
  file_name: z.string(),
});
