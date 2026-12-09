import "server-only";

import { apiFailure } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { isV1Error } from "@/lib/erp/v1-client";
import { safeLog } from "@/lib/security/redact";

const HTTP_FOR_CODE: Record<string, number> = {
  ACCOUNT_LOCKED: 429,
  OTP_LOCKED: 429,
};

/**
 * Turn an ERP failure into the portal's envelope. Only the fixed `code`, the
 * numbers the UI needs and the ERP `message` for the codes the docs say to show
 * leave the server. Tokens, codes and ids never appear here.
 */
export function failFromError(error: unknown) {
  if (isV1Error(error)) {
    const details: Record<string, unknown> = {};
    if (error.attemptsLeft !== undefined)
      details.attemptsLeft = error.attemptsLeft;
    if (error.retryIn !== undefined) details.retryIn = error.retryIn;
    return apiFailure(
      error.code.toLowerCase(),
      HTTP_FOR_CODE[error.code] ?? error.status,
      {
        ...(Object.keys(details).length ? { details } : {}),
        ...(error.fields
          ? { details: { ...details, fields: error.fields } }
          : {}),
      },
    );
  }
  const kind = error instanceof AppError ? error.kind : "server";
  safeLog.warn("auth route failure", { kind });
  return apiFailure(
    kind === "rate_limited" ? "rate_limited" : "unavailable",
    kind === "rate_limited" ? 429 : 503,
  );
}
