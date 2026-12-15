import { NextResponse } from "next/server";
import { apiFailure } from "@/lib/api/response";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";

/**
 * Save failure from a master. Field messages the ERP names (`fields`) go to the
 * matching form field; a validation message with no field (the ERP writes these for
 * the user, for example "Row 2: write a strength as an amount and a unit") goes to
 * `form`. Stale edit is 409, a missing record 404; nothing else leaves the server.
 */
export function failMasterSave(
  error: unknown,
  fieldMap: Record<string, string> = {},
) {
  if (isV1Error(error)) {
    if (error.code === "VALIDATION_ERROR") {
      const fieldErrors: Record<string, string[]> = {};
      if (error.fields)
        for (const [field, message] of Object.entries(error.fields))
          fieldErrors[fieldMap[field] ?? field] = [message];
      else if (error.serverMessage) fieldErrors.form = [error.serverMessage];
      if (Object.keys(fieldErrors).length)
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "validation_error",
              kind: "validation",
              fieldErrors,
            },
          },
          { status: 422 },
        );
    }
    if (error.code === "NOT_FOUND") return apiFailure("not_found", 404);
    if (error.code === "CONFLICT") return apiFailure("conflict", 409);
  }
  return failFromError(error);
}

/** Delete failure: a record in use (422 with no field) is 409 `master_in_use` with the ERP's sentence. */
export function failMasterDelete(error: unknown) {
  if (isV1Error(error)) {
    if (error.code === "VALIDATION_ERROR" && !error.fields?.modified)
      return apiFailure("master_in_use", 409, {
        details: { message: error.serverMessage ?? null },
      });
    if (error.code === "NOT_FOUND") return apiFailure("not_found", 404);
    if (error.code === "CONFLICT") return apiFailure("conflict", 409);
  }
  return failFromError(error);
}
