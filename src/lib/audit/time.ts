/** Always UTC, always `YYYY-MM-DDTHH:MM:SS.SSSZ` (three ms digits, literal Z). */
export function toUtcIso(date: Date) {
  if (Number.isNaN(date.getTime())) throw new RangeError("Invalid date");
  return date.toISOString();
}

/** Clinic timezone is pending OD-6; IST is the working default. */
export const DEFAULT_CLINIC_TIME_ZONE = "Asia/Kolkata";

/** `{ date: "01 Jan 2027", time: "05:15" }` in `timeZone` for a UTC ISO string. */
export function activityTimeParts(
  iso: string,
  timeZone = DEFAULT_CLINIC_TIME_ZONE,
) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    date: `${get("day")} ${get("month")} ${get("year")}`,
    time: `${get("hour")}:${get("minute")}`,
  };
}

/** "DD MMM YYYY HH:MM" in the given timezone. */
export function formatActivityTime(iso: string, timeZone?: string) {
  const { date, time } = activityTimeParts(iso, timeZone);
  return `${date} ${time}`;
}
