import type { PlainUiLabelKey } from "@/types";

export type ReadingKind = "body_fat" | "muscle_mass";
export const READING_RANGE: Record<ReadingKind, { min: number; max: number }> =
  {
    body_fat: { min: 3, max: 70 },
    muscle_mass: { min: 10, max: 70 },
  };

/** Whole or one-decimal number with a dot; no comma, sign, exponent or text. */
const NUMBER = /^\d+(\.\d+)?$/;

export type ReadingCheck =
  { ok: true; value: number } | { ok: false; key: PlainUiLabelKey };

/** END-010 AC-3 to AC-5: required, at most one decimal, then the range for the kind. */
export function checkReading(kind: ReadingKind, raw: string): ReadingCheck {
  const text = raw.trim();
  if (!text) return { ok: false, key: "ENDO_READING_VALUE_REQUIRED_ERROR" };
  if (!NUMBER.test(text))
    return { ok: false, key: "ENDO_READING_VALUE_REQUIRED_ERROR" };
  if ((text.split(".")[1] ?? "").length > 1)
    return { ok: false, key: "ENDO_READING_DECIMAL_ERROR" };
  const value = Number(text);
  const { min, max } = READING_RANGE[kind];
  if (value < min || value > max)
    return {
      ok: false,
      key:
        kind === "body_fat"
          ? "ENDO_READING_BODY_FAT_RANGE_ERROR"
          : "ENDO_READING_MUSCLE_RANGE_ERROR",
    };
  return { ok: true, value };
}
