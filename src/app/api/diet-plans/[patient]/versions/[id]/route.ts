import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapPlan } from "@/lib/diet-plans/types";

/** GET /api/diet-plans/<patient>/versions/<id>: one published version, live or replaced (`diet_plans.version`). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ patient: string; id: string }> },
) {
  const { patient, id } = await params;
  if (!patient || !id || patient.length > 140 || id.length > 140)
    return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.diet_plans.version",
      undefined,
      { http: "GET", query: { patient, id } },
    );
    const res = apiSuccess(mapPlan(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("not_found", 404);
    return failFromError(error);
  }
}
