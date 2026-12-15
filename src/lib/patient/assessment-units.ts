/** Unit conversion for the assessment form. The ERP stores kg and cm; staff may type lb, in or ft + in. */
export const LB_PER_KG = 2.20462;
const CM_PER_IN = 2.54;
const IN_PER_FT = 12;

const round1 = (n: number) => Math.round(n * 10) / 10;

export type ShownUnit = "kg" | "lb" | "cm" | "in" | "ft";

/** A typed value in `unit` as the stored value (kg or cm), one decimal; NaN when it is not a number. */
export function toStored(text: string, unit: ShownUnit, inches = ""): number {
  const clean = text.trim();
  if (!/^\d+(\.\d+)?$/.test(clean)) return NaN;
  const n = Number(clean);
  if (unit === "kg" || unit === "cm") return round1(n);
  if (unit === "lb") return round1(n / LB_PER_KG);
  if (unit === "in") return round1(n * CM_PER_IN);
  // ft: the inches box is optional
  const extra = inches.trim();
  if (extra && !/^\d+(\.\d+)?$/.test(extra)) return NaN;
  return round1((n * IN_PER_FT + (extra ? Number(extra) : 0)) * CM_PER_IN);
}

/** A stored value as the text to show in `unit`. For ft this is the whole feet; see `inchesPart`. */
export function fromStored(stored: number, unit: ShownUnit): string {
  if (unit === "kg" || unit === "cm") return String(stored);
  if (unit === "lb") return String(round1(stored * LB_PER_KG));
  if (unit === "in") return String(round1(stored / CM_PER_IN));
  return String(Math.floor(stored / CM_PER_IN / IN_PER_FT));
}

/** The inches left over after whole feet. */
export function inchesPart(stored: number): string {
  const totalIn = stored / CM_PER_IN;
  return String(round1(totalIn - Math.floor(totalIn / IN_PER_FT) * IN_PER_FT));
}
