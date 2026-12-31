import { z } from "zod";

const erpFlags = z.object({
  page: z.number().int(),
  page_size: z.number().int(),
  total: z.number().int().nonnegative(),
  rows: z.array(
    z.object({
      flag: z.string(),
      patient: z.string(),
      patient_name: z.string().nullable(),
      clinic: z.string().nullable(),
      since: z.string(),
      escalated: z.boolean(),
      escalated_by: z.string().nullable(),
      hunger: z.string().nullable(),
      mood: z.string().nullable(),
      entries: z.array(
        z.object({ reason: z.string(), days: z.number().int() }),
      ),
      medicines: z.array(z.object({ name: z.string(), dose: z.string() })),
    }),
  ),
});

export type FlagRow = {
  id: string;
  patientId: string;
  patientName: string;
  clinic: string | null;
  /** Clinic day `YYYY-MM-DD` the flag covers from. */
  since: string;
  escalated: boolean;
  hunger: "UP" | "DOWN" | null;
  mood: "GOOD" | "OKAY" | "BAD" | null;
  entries: { reason: string; days: number }[];
  medicines: { name: string; dose: string }[];
};
export type FlagList = {
  page: number;
  pageSize: number;
  total: number;
  rows: FlagRow[];
};

/** Hunger as the app records it: "Increased" shows Up, "Decreased" Down. */
const hungerOf = (value: string | null): FlagRow["hunger"] =>
  value === "Increased" ? "UP" : value === "Decreased" ? "DOWN" : null;

/** Five moods; Very good and Good show Good, Bad and Very bad show Bad (ERP guide). */
function moodOf(value: string | null): FlagRow["mood"] {
  const v = value?.toLowerCase();
  if (v === "very good" || v === "good") return "GOOD";
  if (v === "bad" || v === "very bad") return "BAD";
  return v ? "OKAY" : null;
}

export function mapFlags(input: unknown): FlagList {
  const data = erpFlags.parse(input);
  return {
    page: data.page,
    pageSize: data.page_size,
    total: data.total,
    rows: data.rows.map((r) => ({
      id: r.flag,
      patientId: r.patient,
      patientName: r.patient_name ?? r.patient,
      clinic: r.clinic,
      since: r.since,
      escalated: r.escalated,
      hunger: hungerOf(r.hunger),
      mood: moodOf(r.mood),
      entries: r.entries,
      medicines: r.medicines,
    })),
  };
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** `2026-12-05` -> `05 Dec` (a clinic day, so no time zone maths). */
export function formatFlagDay(day: string) {
  const [, month, date] = day.split("-");
  const name = MONTHS[Number(month) - 1];
  return name ? `${date} ${name}` : day;
}
