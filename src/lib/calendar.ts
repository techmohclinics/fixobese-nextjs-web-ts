/** Pure date helpers for the calendar. Dates are ISO `YYYY-MM-DD` strings in local calendar terms (no time zones). */
export const pad = (n: number) => String(n).padStart(2, "0");
export const toIso = (y: number, m: number, d: number) =>
  `${y}-${pad(m + 1)}-${pad(d)}`;

export function parseIso(value: string | undefined) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const date = new Date(y, m, d);
  return date.getFullYear() === y &&
    date.getMonth() === m &&
    date.getDate() === d
    ? { y, m, d }
    : null;
}

export const daysInMonth = (y: number, m: number) =>
  new Date(y, m + 1, 0).getDate();

/** Weeks (Sunday first) of a month; leading and trailing blanks are `null`. */
export function monthGrid(y: number, m: number) {
  const lead = new Date(y, m, 1).getDay();
  const cells: (number | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: daysInMonth(y, m) }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) =>
    cells.slice(w * 7, w * 7 + 7),
  );
}

export const isOutOfRange = (iso: string, min?: string, max?: string) =>
  (!!min && iso < min) || (!!max && iso > max);
