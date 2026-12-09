import "server-only";

import { randomUUID } from "node:crypto";
import { AppError } from "@/lib/errors/app-error";
import { redact, safeLog } from "@/lib/security/redact";
import { toUtcIso } from "@/lib/audit/time";
import {
  auditEventSchema,
  type AuditEvent,
  type AuditOutcome,
} from "@/lib/audit/schema";

/** Where events go (ERPNext or a portal store, decided in OD-1). */
export type AuditSink = { write(event: AuditEvent): Promise<void> };

/** Placeholder sink: one redacted structured log line. Replaced once OD-1 decides persistence. */
export const logAuditSink: AuditSink = {
  async write(event) {
    safeLog.info("audit", event);
  },
};

export type AuditInput = {
  actor: string;
  role: string;
  action: string;
  recordType: string;
  recordId: string;
  outcome: AuditOutcome;
  meta?: Record<string, unknown>;
};

export type RecordOptions = {
  /**
   * Mutations: if the event cannot be written, fail the request with `ERR_SERVER`
   * instead of committing unaudited (default proposal for OD-1). Failure/denied
   * events leave the user flow untouched.
   */
  critical?: boolean;
  requestId?: string;
  now?: Date;
};

export function createAudit(sink: AuditSink) {
  return {
    /** Builds, validates and writes one event; secrets in `meta` are redacted. */
    async record(input: AuditInput, options: RecordOptions = {}) {
      const event = auditEventSchema.parse({
        id: randomUUID(),
        actor: input.actor,
        role: input.role,
        action: input.action,
        record: { type: input.recordType, id: input.recordId },
        outcome: input.outcome,
        timestamp: toUtcIso(options.now ?? new Date()),
        ...(input.meta ? { meta: redact(input.meta) } : {}),
      });
      try {
        await sink.write(event);
      } catch {
        safeLog.error("audit write failed", {
          requestId: options.requestId,
          action: input.action,
          outcome: input.outcome,
        });
        if (options.critical) {
          throw new AppError({
            kind: "server",
            code: "audit_unavailable",
            requestId: options.requestId,
          });
        }
      }
      return event;
    },
  };
}

/** Process-wide instance using the placeholder sink. */
export const audit = createAudit(logAuditSink);
