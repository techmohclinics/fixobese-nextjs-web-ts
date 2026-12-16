import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { isDay, mapFoodWeek } from "@/lib/patient/food-log";

/**
 * GET /api/patients/<id>/food-log/week?date=: the Monday-to-Sunday summary of the week
 * holding `date` (`portal.food_log.week`, `food_log.view`). The ERP does the arithmetic.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  const date = new URL(request.url).searchParams.get("date");
  if (date !== null && !isDay(date)) return apiFailure("invalid_request", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.food_log.week",
      undefined,
      { http: "GET", query: { patient: id, ...(date ? { date } : {}) } },
    );
    const res = apiSuccess(mapFoodWeek(data));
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
