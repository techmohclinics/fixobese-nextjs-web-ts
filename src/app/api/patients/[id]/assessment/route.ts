import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  mapAssessmentRecord,
  mapRecordState,
} from "@/lib/patient/assessment-record";
import {
  assessmentSaveInput,
  mapSaveFieldErrors,
} from "@/lib/patient/assessment-save";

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

/**
 * POST /api/patients/<id>/assessment: save changed answers (`portal.assessment.save`,
 * capability `assessment.edit`; `sex` also needs `patient.edit_demographics`). The ERP
 * checks scope, capabilities and the token; a save never submits. 409 means someone else
 * saved first. Nothing is written unless every field is valid.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsed = assessmentSaveInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!id || id.length > 140 || !parsed.success)
    return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.assessment.save",
      {
        patient: id,
        answers: parsed.data.answers,
        expected_modified: parsed.data.expectedModified,
        ...(parsed.data.sex ? { sex: parsed.data.sex } : {}),
        ...(parsed.data.labs && Object.keys(parsed.data.labs).length
          ? {
              labs: parsed.data.labs,
              ...(parsed.data.labsMeasuredOn
                ? { labs_measured_on: parsed.data.labsMeasuredOn }
                : {}),
            }
          : {}),
      },
    );
    const changed = (data as { changed_sections?: number[] }).changed_sections;
    const res = apiSuccess({
      state: mapRecordState(data),
      changedSections: Array.isArray(changed) ? changed : [],
    });
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error)) {
      if (error.code === "OUT_OF_SCOPE") return apiFailure("not_found", 404);
      if (error.code === "VALIDATION_ERROR" && error.fields)
        return apiFailure("validation_error", 422, {
          details: { fields: mapSaveFieldErrors(error.fields) },
        });
    }
    return failFromError(error);
  }
}
