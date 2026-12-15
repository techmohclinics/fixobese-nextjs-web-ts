import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  attachmentInputSchema,
  mapIssueFields,
  uploadTicketSchema,
} from "@/lib/prescribing/erp-issue";

/**
 * POST /api/patients/<id>/prescriptions/attachment: step 1 of the note's
 * attachment. Returns the upload link, the exact headers for the PUT and the
 * ticket to send to the issue call.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsed = attachmentInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("invalid_request", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.prescriptions.attachment_upload",
      { patient: id, file_name: parsed.data.fileName, size: parsed.data.size },
    );
    const t = uploadTicketSchema.parse(data);
    return finish(
      apiSuccess({
        uploadUrl: t.upload_url,
        headers: t.headers,
        ticket: t.ticket,
        uploadExpiresIn: t.upload_expires_in,
      }),
    );
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error)) {
      if (error.code === "OUT_OF_SCOPE") return apiFailure("not_found", 404);
      if (error.code === "VALIDATION_ERROR" && error.fields)
        return apiFailure("validation_error", 422, {
          details: { fields: mapIssueFields(error.fields) },
        });
    }
    return failFromError(error);
  }
}
