import { z } from "zod";

const nextGroups = z.array(
  z.object({
    heading: z.string(),
    window: z.string(),
    doses: z.array(
      z.object({ name: z.string(), strength: z.string().nullish() }),
    ),
  }),
);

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
  next_dose: z
    .object({
      summary: z.string(),
      text: z.string(),
      // 2026-12-30: the slot as in the day schedule, with strengths. Older answers have none.
      groups: nextGroups.optional(),
    })
    .nullable(),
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
  /** The next dose's slot, with each dose's strength (empty until the ERP sends it). */
  nextDoseGroups: {
    heading: string;
    window: string;
    doses: { name: string; strength: string | null }[];
  }[];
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
    nextDoseGroups: (s.next_dose?.groups ?? [])
      .filter((g) => g.doses.length > 0)
      .map((g) => ({
        ...g,
        doses: g.doses.map((d) => ({
          name: d.name,
          strength: d.strength ?? null,
        })),
      })),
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

const historySchema = z.object({
  empty: z.string().nullable(),
  courses: z.array(
    z.object({
      name: z.string(),
      form: z.string().nullable(),
      status: z.string(),
      stop_detail: z.string().nullish(),
      steps: z.array(
        z.object({
          start: z.string(),
          dates: z.string(),
          length: z.string(),
          dose: z.string(),
          change_label: z.string(),
          when: z.string().nullish(),
          starts: z.string().nullable(),
          current: z.boolean(),
          prescriber: z.string().nullish(),
          prescription: z.string(),
          rx_number: z.string().nullish(),
          file_name: z.string().nullish(),
        }),
      ),
    }),
  ),
});

export const HISTORY_STATUSES = ["Ongoing", "Finished", "Stopped"] as const;
export type HistoryStatus = (typeof HISTORY_STATUSES)[number];

export type DoseHistory = {
  /** True when the patient has no medicines at all (not just an empty filter). */
  none: boolean;
  courses: {
    name: string;
    form: string | null;
    status: "ONGOING" | "FINISHED" | "STOPPED" | null;
    /** The ERP's own "Stopped on … · reason · prescriber" line. */
    stopDetail: string | null;
    /** Oldest first. */
    steps: {
      key: string;
      dates: string;
      length: string;
      dose: string;
      changeLabel: string;
      when: string | null;
      /** "Starts 15 Dec" for a step that has not begun. */
      starts: string | null;
      current: boolean;
      prescriber: string | null;
      prescriptionId: string;
      rxNumber: string | null;
      fileName: string | null;
    }[];
  }[];
};

const COURSE_STATUS = {
  ongoing: "ONGOING",
  finished: "FINISHED",
  stopped: "STOPPED",
} as const;

/** `portal.medicines.history`. Texts (dates, length, change label) are the ERP's. */
export function mapDoseHistory(input: unknown): DoseHistory {
  const h = historySchema.parse(input);
  return {
    none: h.empty !== null,
    courses: h.courses.map((c) => ({
      name: c.name,
      form: c.form,
      status:
        COURSE_STATUS[c.status.toLowerCase() as keyof typeof COURSE_STATUS] ??
        null,
      stopDetail: c.stop_detail ?? null,
      steps: [...c.steps]
        .sort((a, b) => a.start.localeCompare(b.start))
        .map((s) => ({
          key: `${s.prescription}-${s.start}`,
          dates: s.dates,
          length: s.length,
          dose: s.dose,
          changeLabel: s.change_label,
          when: s.when ?? null,
          starts: s.starts,
          current: s.current,
          prescriber: s.prescriber ?? null,
          prescriptionId: s.prescription,
          rxNumber: s.rx_number ?? null,
          fileName: s.file_name ?? null,
        })),
    })),
  };
}
