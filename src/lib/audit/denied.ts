import "server-only";

import { audit } from "@/lib/audit/record";
import { getSession } from "@/lib/auth/session";
import { isV1Error } from "@/lib/erp/v1-client";
import { safeLog } from "@/lib/security/redact";

/** What the ERP refuses with when the signed-in user may not do a thing or see a patient. */
const DENIED_CODES = ["FORBIDDEN", "OUT_OF_SCOPE"];
/** The ids a route sends that name the record being touched. Never the whole body. */
const RECORD_KEYS = [
  "patient",
  "document",
  "appointment",
  "request",
  "plan",
  "callback",
];

const pick = (source: unknown): string | undefined => {
  if (!source || typeof source !== "object") return undefined;
  for (const key of RECORD_KEYS) {
    const v = (source as Record<string, unknown>)[key];
    if (typeof v === "string" && v.length > 0 && v.length <= 140)
      return `${key}:${v}`;
  }
  return undefined;
};

/**
 * Portal-side audit of a refused call (ADM-049 AC-1): who (user and role), which endpoint, which
 * record id, outcome "denied", UTC time. Only the endpoint name, the refusal code and one record
 * id are written, never the request body, query values, tokens or ERP text. It never changes the
 * answer to the browser and never throws.
 */
export async function auditDenied(
  error: unknown,
  endpoint: string,
  body: unknown,
  query?: Record<string, string | number | undefined>,
) {
  if (!isV1Error(error) || !DENIED_CODES.includes(error.code)) return;
  try {
    const session = await getSession();
    if (session.status !== "ok") return;
    const record = pick(body) ?? pick(query) ?? "-";
    await audit.record({
      actor: session.me.user.id,
      role: session.me.roles.map((r) => r.id).join(",") || "unknown",
      action: endpoint,
      recordType: "api_call",
      recordId: record,
      outcome: "denied",
      meta: { code: error.code, status: error.status },
    });
  } catch {
    safeLog.warn("denied audit skipped", { endpoint });
  }
}
