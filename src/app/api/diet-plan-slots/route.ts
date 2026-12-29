import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { mapMealSlots } from "@/lib/diet-plans/meal-slots";

/**
 * GET /api/diet-plan-slots (`portal.diet_plans.meal_slots`, `food_log.view`): the meal slots a
 * plan is built on, for a patient who has no plan yet (the keys and order match a plan's meals).
 */
export async function GET() {
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.diet_plans.meal_slots",
      undefined,
      { http: "GET" },
    );
    const res = apiSuccess(mapMealSlots(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
