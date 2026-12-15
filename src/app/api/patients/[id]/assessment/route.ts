import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapAssessmentRecord } from "@/lib/patient/assessment-record";

/**
 * GET /api/patients/<id>/assessment: the question list and the patient's record
 * (`portal.assessment.questions` + `portal.assessment.get`). An unknown patient and one
 * outside the user's scope answer the same 404.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  try {
    const questions = await staffCall<unknown>(
      "portal.assessment.questions",
      undefined,
      { http: "GET" },
    );
    const record = await staffCall<unknown>(
      "portal.assessment.get",
      undefined,
      {
        http: "GET",
        query: { patient: id },
      },
    );
    const res = apiSuccess(mapAssessmentRecord(questions.data, record.data));
    res.headers.set("Cache-Control", "no-store");
    return record.finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("not_found", 404);
    return failFromError(error);
  }
}
