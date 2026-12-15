import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  ISSUE_ERROR_CODES,
  issueInputSchema,
  mapIssueFields,
  mapIssueResult,
  toErpIssueBody,
} from "@/lib/prescribing/erp-issue";

/**
 * POST /api/patients/<id>/prescriptions/issue (portal.prescriptions.issue).
 * Requires an Idempotency-Key so a retry returns the same prescription. The
 * patient is the path id; nothing about the prescriber or clinic is accepted.
 * A rule failure comes back as 422 with `details.fields` keyed `rows.<i>.<field>`.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  const parsed = issueInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("invalid_request", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.prescriptions.issue",
      toErpIssueBody(id, parsed.data),
      { idempotencyKey: key },
    );
    return finish(apiSuccess(mapIssueResult(data)));
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error)) {
      if (error.code === "VALIDATION_ERROR" && error.fields)
        return apiFailure("validation_error", 422, {
          details: { fields: mapIssueFields(error.fields) },
        });
      const mapped = ISSUE_ERROR_CODES[error.code];
      if (mapped) return apiFailure(mapped.code, mapped.status);
    }
    return failFromError(error);
  }
}
