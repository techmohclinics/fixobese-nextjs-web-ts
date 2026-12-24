import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapBuilder } from "@/lib/diet-plans/types";

/** GET /api/diet-plans/<patient>: the plan builder's data: draft, newest published version, targets, versions and the consult flag (`diet_plans.plan`). Out of scope is the same 404 as an unknown patient. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ patient: string }> },
) {
  const { patient } = await params;
  if (!patient || patient.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.diet_plans.plan",
      undefined,
      { http: "GET", query: { patient } },
    );
    const res = apiSuccess(mapBuilder(data));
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
