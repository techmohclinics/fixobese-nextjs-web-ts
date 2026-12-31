import { z } from "zod";

export const HEALTH_KINDS = [
  "weight",
  "waist",
  "height",
  "body_fat",
  "muscle_mass",
] as const;
export type HealthKind = (typeof HEALTH_KINDS)[number];

/** Ranges of the ERP (`portal.health.record` and `record_body_comp`). */
export const HEALTH_RANGE: Record<
  HealthKind,
  { min: number; max: number; unit: string }
> = {
  weight: { min: 30, max: 250, unit: "kg" },
  waist: { min: 50, max: 200, unit: "cm" },
  height: { min: 120, max: 220, unit: "cm" },
  body_fat: { min: 3, max: 70, unit: "%" },
  muscle_mass: { min: 10, max: 70, unit: "%" },
};
export const BODY_COMP_KINDS: readonly HealthKind[] = [
  "body_fat",
  "muscle_mass",
];

const reading = z.object({
  added_by: z.enum(["patient", "clinic"]),
  measured_on: z.string(),
  unit: z.string(),
  value: z.number(),
});
const item = z.object({
  kind: z.enum(HEALTH_KINDS),
  unit: z.string(),
  latest: reading.nullable(),
  recent: z.array(reading),
  trend: z.enum(["up", "down", "same"]).nullable(),
  check_at_next_visit: z.boolean().nullable(),
});
const summary = z.object({ items: z.array(item) });

export type HealthReading = {
  by: "patient" | "clinic";
  on: string;
  unit: string;
  value: number;
};
export type HealthItem = {
  kind: HealthKind;
  unit: string;
  recent: HealthReading[];
  checkAtNextVisit: boolean;
};

const mapReading = (r: z.infer<typeof reading>): HealthReading => ({
  by: r.added_by,
  on: r.measured_on,
  unit: r.unit,
  value: r.value,
});

export function mapHealthData(input: unknown): HealthItem[] {
  return summary.parse(input).items.map((i) => ({
    kind: i.kind,
    unit: i.unit,
    recent: i.recent.slice(0, 6).map(mapReading),
    checkAtNextVisit: i.check_at_next_visit === true,
  }));
}

export const healthRecordInput = z.object({
  kind: z.enum(HEALTH_KINDS),
  value: z.number(),
});

export type MeasurementCheck =
  | { ok: true; value: number }
  | { ok: false; reason: "required" | "decimal" | "range" };

/** Required, a plain number with at most one decimal, then the range of the kind. */
export function checkMeasurement(
  kind: HealthKind,
  raw: string,
): MeasurementCheck {
  const text = raw.trim();
  if (!/^\d+(\.\d+)?$/.test(text)) return { ok: false, reason: "required" };
  if ((text.split(".")[1] ?? "").length > 1)
    return { ok: false, reason: "decimal" };
  const value = Number(text);
  const { min, max } = HEALTH_RANGE[kind];
  return value < min || value > max
    ? { ok: false, reason: "range" }
    : { ok: true, value };
}
