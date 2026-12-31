import { MedicineRuleError } from "./types";

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parse `YYYY-MM-DD` as a UTC midnight instant; anything else is an error. */
export function parseDate(iso: string) {
  const match = ISO.exec(iso);
  if (!match) throw new MedicineRuleError("invalid_date");
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  if (toIso(date) !== iso) throw new MedicineRuleError("invalid_date");
  return date;
}

export const toIso = (date: Date) => date.toISOString().slice(0, 10);

export function addDays(iso: string, days: number) {
  const date = parseDate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return toIso(date);
}

/** Calendar months with end-of-month clamping (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(iso: string, months: number) {
  const date = parseDate(iso);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return toIso(date);
}

export const weekdayOf = (iso: string) => parseDate(iso).getUTCDay();

/** English short month names for the fixed step-range format. */
export const MONTHS = [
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
] as const;

const parts = (iso: string) => {
  const date = parseDate(iso);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth(),
    day: String(date.getUTCDate()).padStart(2, "0"),
  };
};

/** '14 Nov 2026', '01 – 28 Jul 2026', '26 Aug – 22 Sep 2026', '28 Dec 2026 – 24 Jan 2027'. */
export function formatStepRange(start: string, end: string) {
  const a = parts(start);
  const b = parts(end);
  if (start === end) return `${a.day} ${MONTHS[a.month]} ${a.year}`;
  if (a.year !== b.year)
    return `${a.day} ${MONTHS[a.month]} ${a.year} – ${b.day} ${MONTHS[b.month]} ${b.year}`;
  if (a.month !== b.month)
    return `${a.day} ${MONTHS[a.month]} – ${b.day} ${MONTHS[b.month]} ${b.year}`;
  return `${a.day} – ${b.day} ${MONTHS[b.month]} ${b.year}`;
}

/** '26 Nov' for "Starts 26 Nov". */
export function formatDayMonth(iso: string) {
  const p = parts(iso);
  return `${p.day} ${MONTHS[p.month]}`;
}
