import { apiFailure } from "@/lib/api/response";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";

/** The ERP's domain refusals (409). The browser gets the lower-case code, never the ERP's sentence. */
const DOMAIN = [
  "SLOT_TAKEN",
  "NO_NUTRITIONIST", // before step 2 of the rename
  "NO_DIETITIAN",
  "VISIT_NOT_OPEN",
  "VISIT_NOT_STARTED",
  "OUTCOME_RECORDED",
  "NOT_ONLINE",
  "NO_MEETING_LINK",
  "CALLBACK_NOT_OPEN",
  "NO_VISITS_LEFT",
  "PACKAGE_COMPLETED",
  "PAIR_REQUIRED",
  "SESSION_REQUEST_NOT_OPEN",
  "WORKOUT_PLAN_NOT_RUNNING",
  "WORKOUT_PLAN_ENDED",
] as const;

/**
 * Failure of a scheduling call (ADM-050). An out-of-scope or unknown visit is the same 404,
 * a domain refusal is a 409 with its code and the one value the message needs
 * (`current` outcome, call-back `status`), a stale save is 409 `conflict`.
 */
export function failScheduling(error: unknown) {
  if (isV1Error(error)) {
    if (error.code === "OUT_OF_SCOPE") return apiFailure("not_found", 404);
    if ((DOMAIN as readonly string[]).includes(error.code)) {
      const { current, status, service, reason } = error.details;
      return apiFailure(error.code.toLowerCase(), 409, {
        details: {
          ...(typeof current === "string" ? { current } : {}),
          ...(typeof status === "string" ? { status } : {}),
          ...(typeof service === "string" ? { service } : {}),
          ...(typeof reason === "string" ? { reason } : {}),
        },
      });
    }
    if (error.code === "CONFLICT") return apiFailure("conflict", 409);
    if (error.code === "VALIDATION_ERROR" && error.fields) {
      return apiFailure("validation_error", 422, {
        details: { fields: Object.keys(error.fields) },
      });
    }
  }
  return failFromError(error);
}
