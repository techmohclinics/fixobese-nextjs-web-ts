import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  DEMO_ASSESSMENT_HISTORY,
  DEMO_NEXT_RETAKE,
} from "@/lib/patient/fixtures/assessment-history";
import { mapPatientOverview } from "@/lib/patient/erp-overview";

/**
 * GET /api/patients/<id> (portal.patient.overview, header, care team and upcoming visits).
 * An unknown patient and one outside the user's scope answer the same 404, so
 * the page cannot tell them apart (SHR-002 AC-7).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.patient.overview",
      undefined,
      { http: "GET", query: { patient: id } },
    );
    const overview = mapPatientOverview(data);
    // Dummy history for building the card, only when explicitly switched on.
    if (process.env.DEMO_ASSESSMENT_HISTORY === "true" && overview.assessment) {
      overview.assessment.history = DEMO_ASSESSMENT_HISTORY;
      overview.assessment.nextRetakeAt = DEMO_NEXT_RETAKE;
    }
    const res = apiSuccess(overview);
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (
      isV1Error(error) &&
      (error.code === "OUT_OF_SCOPE" || error.code === "NOT_FOUND")
    )
      return apiFailure("not_found", 404);
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
