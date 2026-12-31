import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapCustomFoods } from "@/lib/patient/food-log";

/**
 * GET /api/patients/<id>/custom-foods: the foods the patient typed in the app
 * (`portal.foods.custom_foods`, `food_log.view`). Read only: there is no write route,
 * staff never add, edit or delete a custom food. Out of scope is the same 404 as unknown.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.foods.custom_foods",
      undefined,
      { http: "GET", query: { patient: id } },
    );
    const res = apiSuccess({ foods: mapCustomFoods(data) });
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
