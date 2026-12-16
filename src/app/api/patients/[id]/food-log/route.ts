import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  isDay,
  mapFoodDay,
  mapLoggedDays,
  weekOf,
} from "@/lib/patient/food-log";

/**
 * GET /api/patients/<id>/food-log?date=YYYY-MM-DD: one day of the patient's food log
 * (`portal.food_log.day`, `food_log.view`; today when no date) and the days of that week
 * that have food (`logged_days`, for the dots). Read only. Out of scope is the same 404 as
 * an unknown patient.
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
    const day = await staffCall<unknown>("portal.food_log.day", undefined, {
      http: "GET",
      query: { patient: id, ...(date ? { date } : {}) },
    });
    const food = mapFoodDay(day.data);
    const week = weekOf(food.date);
    const dots = await staffCall<unknown>(
      "portal.food_log.logged_days",
      undefined,
      {
        http: "GET",
        query: { patient: id, start: week[0], end: week[6] },
      },
    );
    const res = apiSuccess({ day: food, loggedDays: mapLoggedDays(dots.data) });
    res.headers.set("Cache-Control", "no-store");
    return dots.finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("not_found", 404);
    return failFromError(error);
  }
}
