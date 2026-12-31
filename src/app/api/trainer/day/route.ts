import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { dayQuery, mapMarkingDay } from "@/lib/trainer/marking";

/**
 * GET /api/trainer/day?patient=&date= (`portal.exercise_logs.exercise_day`, `workout_plan.view`):
 * one day for the marking screen. The ERP says whether this person may mark it (`can_mark`).
 * A patient outside the trainer's care is the same 404 as an unknown one.
 */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const parsed = dayQuery.safeParse({
    patient: q.get("patient"),
    date: q.get("date"),
  });
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.exercise_logs.exercise_day",
      undefined,
      { http: "GET", query: parsed.data },
    );
    const res = apiSuccess(mapMarkingDay(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("not_found", 404);
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
