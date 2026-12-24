import type { LabelTranslator } from "@/types";

/** Clinic timezone until OD-6 is confirmed. Dates are never shown in the browser's zone. */
export const CLINIC_TIMEZONE = "Asia/Kolkata";

export type VisitMode = "in_person" | "online";

type Parts = {
  year: number;
  month: string;
  day: number;
  weekday: string;
  hour: string;
  minute: string;
};

/** Calendar parts of an instant in the clinic timezone (English names, 24-hour clock). */
function partsOf(instant: Date | string, timeZone: string): Parts {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "short",
      day: "numeric",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(instant))
      .map((p) => [p.type, p.value]),
  );
  return {
    year: Number(parts.year),
    month: parts.month,
    day: Number(parts.day),
    weekday: parts.weekday,
    hour: parts.hour,
    minute: parts.minute,
  };
}

const sameDay = (a: Parts, b: Parts) =>
  a.year === b.year && a.month === b.month && a.day === b.day;
const time = (p: Parts) => `${p.hour}:${p.minute}`;
const pad = (n: number) => String(n).padStart(2, "0");

/** '08 Dec' in the clinic timezone. */
export function formatClinicDate(
  instant: Date | string,
  timeZone = CLINIC_TIMEZONE,
) {
  const p = partsOf(instant, timeZone);
  return `${pad(p.day)} ${p.month}`;
}

/** 'Today · 09:30', or 'Sat 12 Dec · 14:05' (day without a leading zero). */
export function formatVisitWhen(
  instant: Date | string,
  now: Date,
  t: LabelTranslator,
  timeZone = CLINIC_TIMEZONE,
) {
  const visit = partsOf(instant, timeZone);
  if (sameDay(visit, partsOf(now, timeZone)))
    return t("PATIENT_VISIT_TODAY_LABEL", { time: time(visit) });
  return t("PATIENT_VISIT_DAY_LABEL", {
    date: `${visit.weekday} ${visit.day} ${visit.month}`,
    time: time(visit),
  });
}

/** '12 Dec · 14:05 · Online', or '—' with no visit. */
export function formatNextVisit(
  visit: { at: Date | string; mode: VisitMode } | null | undefined,
  t: LabelTranslator,
  timeZone = CLINIC_TIMEZONE,
) {
  if (!visit) return t("PATIENT_VALUE_NONE_LABEL");
  const p = partsOf(visit.at, timeZone);
  return t("PATIENT_NEXT_VISIT_LABEL", {
    date: `${pad(p.day)} ${p.month}`,
    time: time(p),
    mode: t(
      visit.mode === "online"
        ? "PATIENT_VISIT_MODE_ONLINE_LABEL"
        : "PATIENT_VISIT_MODE_IN_PERSON_LABEL",
    ),
  });
}

/** 'Just now', '5 min ago', '3 h ago', '2 days ago', '2 weeks ago'. */
export function formatAgo(from: Date | string, now: Date, t: LabelTranslator) {
  const seconds = Math.max(
    0,
    Math.floor((now.getTime() - new Date(from).getTime()) / 1000),
  );
  if (seconds < 60) return t("PATIENT_AGO_JUST_NOW_LABEL");
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return t("PATIENT_AGO_MINUTES_LABEL", { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t("PATIENT_AGO_HOURS_LABEL", { n: hours });
  const days = Math.floor(hours / 24);
  if (days < 7)
    return days === 1
      ? t("PATIENT_AGO_DAY_ONE_LABEL")
      : t("PATIENT_AGO_DAYS_LABEL", { n: days });
  const weeks = Math.floor(days / 7);
  return weeks === 1
    ? t("PATIENT_AGO_WEEK_ONE_LABEL")
    : t("PATIENT_AGO_WEEKS_LABEL", { n: weeks });
}

/** The clinic-local calendar date of an instant as `YYYY-MM-DD`. */
export function clinicDateIso(
  instant: Date | string,
  timeZone = CLINIC_TIMEZONE,
) {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(new Date(instant))
    .split("-");
  return `${y}-${m}-${d}`;
}

/** Today as a clinic day, `YYYY-MM-DD`, in the clinic timezone. */
export function clinicToday(
  now: Date = new Date(),
  timeZone = CLINIC_TIMEZONE,
) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** The clinic-local time of an instant as `HH:MM` (24-hour). */
export function clinicTimeHm(
  instant: Date | string,
  timeZone = CLINIC_TIMEZONE,
) {
  const p = partsOf(instant, timeZone);
  return `${p.hour}:${p.minute}`;
}

/** '14 Dec 2026, 09:30' in the clinic timezone. */
export function formatClinicDateTime(
  instant: Date | string,
  timeZone = CLINIC_TIMEZONE,
) {
  const p = partsOf(instant, timeZone);
  return `${pad(p.day)} ${p.month} ${p.year}, ${time(p)}`;
}

/**
 * Whole calendar days from a `YYYY-MM-DD` date (or an ISO time) to today in the clinic
 * timezone; null when the value can't be read or lies in the future.
 */
export function daysSince(
  since: string,
  now: Date,
  timeZone = CLINIC_TIMEZONE,
): number | null {
  const iso = /^\d{4}-\d{2}-\d{2}/.test(since) ? since.slice(0, 10) : null;
  const then = iso
    ? Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10))
    : null;
  if (then === null || Number.isNaN(then)) return null;
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const days = Math.round(
    (Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10)) -
      then) /
      86_400_000,
  );
  return days < 0 ? null : days;
}
