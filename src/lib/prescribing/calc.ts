/**
 * Pure prescribing helpers (END-015, END-016): strength comparison, change-type
 * suggestion, date bounds and end dates. The ERP re-checks every rule when the
 * prescription is issued; these only guide the form.
 */
export const CHANGE_START = "Start";

const MCG: Record<string, number> = {
  mcg: 1,
  ug: 1,
  µg: 1,
  mg: 1000,
  g: 1_000_000,
};
const OTHER = new Set(["ml", "iu"]);

export type Strength = {
  value: number;
  family: "mass" | "ml" | "iu";
  base: number;
};

/** "0.5 mg" -> comparable number in a family; anything else -> null (no suggestion). */
export function parseStrength(
  text: string | null | undefined,
): Strength | null {
  const m = /(\d+(?:[.,]\d+)?)\s*(mcg|µg|ug|mg|g|ml|iu)\b/i.exec(text ?? "");
  if (!m) return null;
  const value = Number(m[1].replace(",", "."));
  const unit = m[2].toLowerCase();
  if (OTHER.has(unit))
    return { value, family: unit as "ml" | "iu", base: value };
  return { value, family: "mass", base: value * MCG[unit] };
}

/** -1, 0, 1, or null when the two cannot be compared (different unit families, unparseable). */
export function compareStrength(
  a: string | null | undefined,
  b: string | null | undefined,
) {
  const x = parseStrength(a);
  const y = parseStrength(b);
  if (!x || !y || x.family !== y.family) return null;
  return x.base === y.base ? 0 : x.base < y.base ? -1 : 1;
}

export type Change = "Start" | "Step-up" | "Maintain" | "Step-down" | "Stop";

/** The change to preselect: no ongoing course -> Start; otherwise compare strengths; unknown -> null. */
export function suggestChange(
  ongoing: boolean,
  currentStrength: string | null,
  newStrength: string | null,
): Change | null {
  if (!ongoing) return "Start";
  if (!newStrength) return null;
  const order = compareStrength(newStrength, currentStrength);
  if (order === null) return null;
  return order > 0 ? "Step-up" : order < 0 ? "Step-down" : "Maintain";
}

const pad = (n: number) => String(n).padStart(2, "0");
const toIso = (d: Date) =>
  `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const fromIso = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

export function addDays(iso: string, days: number) {
  const d = fromIso(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toIso(d);
}

/** Today minus 7 days to today plus 60 days, inclusive (END-016 AC-2). */
export function startBounds(today: string) {
  return { min: addDays(today, -7), max: addDays(today, 60) };
}

function addMonths(iso: string, months: number) {
  const d = fromIso(iso);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
  ).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return toIso(d);
}

/**
 * Last day of a line: start + duration - 1 day. Weeks and days are exact, months
 * are calendar months, an hour-based duration is one day. `null` if unparseable.
 */
export function lastDay(start: string, duration: string | null | undefined) {
  const m = /^(\d+)\s+(Hour|Day|Week|Month)s?$/i.exec((duration ?? "").trim());
  if (!m || !/^\d{4}-\d{2}-\d{2}$/.test(start)) return null;
  const n = Number(m[1]);
  switch (m[2].toLowerCase()) {
    case "hour":
      return start;
    case "day":
      return addDays(start, n - 1);
    case "week":
      return addDays(start, n * 7 - 1);
    default:
      return addDays(addMonths(start, n), -1);
  }
}

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export const WEEK_DAYS = [...DAYS.slice(1), DAYS[0]];
export const weekdayOf = (iso: string) => DAYS[fromIso(iso).getUTCDay()];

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
/** "2026-12-15" -> "15 Dec 2026". */
export function formatIsoDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${String(d).padStart(2, "0")} ${MONTHS[m - 1]} ${y}`;
}
