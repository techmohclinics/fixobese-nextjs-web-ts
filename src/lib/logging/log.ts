import { createHash } from "node:crypto";
import { redact } from "@/lib/security/redact";

/**
 * Structured server log (HRD-006): one JSON object per line with a UTC timestamp, a level and an
 * event name. Fields go through `redact`, and only short scalar values are kept, so a body, a
 * header or a query string cannot be written by passing it in by mistake.
 */
export type LogLevel = "info" | "warn" | "error";
type Scalar = string | number | boolean | null | undefined;

const MAX_VALUE = 200;
const clean = (v: Scalar) =>
  typeof v === "string" && v.length > MAX_VALUE
    ? `${v.slice(0, MAX_VALUE)}...`
    : v;

export function logEvent(
  level: LogLevel,
  event: string,
  fields: Record<string, Scalar> = {},
) {
  const safe = redact(fields);
  const line: Record<string, Scalar> = {
    ts: new Date().toISOString(),
    level,
    event,
  };
  for (const [k, v] of Object.entries(safe))
    if (v === null || ["string", "number", "boolean"].includes(typeof v))
      line[k] = clean(v);
  const text = JSON.stringify(line);
  if (level === "error") console.error(text);
  else if (level === "warn") console.warn(text);
  else console.info(text);
}

/** A short stable id for a person or record, so logs can be followed without naming anyone. */
export const opaqueId = (value: string) =>
  createHash("sha256").update(value).digest("hex").slice(0, 12);

/**
 * `/patients/FXO-0012/activity?date=2026-12-01#x` -> `/patients/:id/activity`. The query and
 * fragment are dropped; a segment that looks like an id, a number, a date or a token is replaced.
 */
export function routePattern(href: string) {
  const path = href.split(/[?#]/)[0] ?? "";
  return (
    path
      .split("/")
      .map((seg) =>
        seg &&
        (/\d/.test(seg) || /^[A-Za-z0-9_-]{16,}$/.test(seg)) &&
        !/^[a-z-]+$/.test(seg)
          ? ":id"
          : seg,
      )
      .join("/") || "/"
  );
}
