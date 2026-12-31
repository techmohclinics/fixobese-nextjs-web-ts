import { z } from "zod";

export const AUDIT_OUTCOMES = [
  "success",
  "failure",
  "locked",
  "denied",
] as const;

const UTC_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/**
 * Audit event as stored or sent (FND-015 AC-1): who, in which role, did what to
 * which record, with what outcome, at a UTC ISO time with exactly 3 ms digits.
 * `meta` is free-form but is always redacted before it gets here.
 */
export const auditEventSchema = z.object({
  id: z.string().min(1),
  actor: z.string().min(1),
  role: z.string().min(1),
  action: z.string().min(1),
  record: z.object({ type: z.string().min(1), id: z.string().min(1) }),
  outcome: z.enum(AUDIT_OUTCOMES),
  timestamp: z.string().regex(UTC_ISO),
  meta: z.record(z.string(), z.unknown()).optional(),
});
export type AuditEvent = z.infer<typeof auditEventSchema>;
export type AuditOutcome = (typeof AUDIT_OUTCOMES)[number];
