import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { mapPortion } from "@/lib/diet-plans/foods";

const query = z.object({
  id: z.string().min(1).max(140),
  measure: z.string().min(1).max(140),
  quantity: z.coerce.number().gt(0).max(1000),
});

/** GET /api/foods/portion?id&measure&quantity: the Cal and macros of a portion for the Add food preview (`diet_plans.portion`). Saves nothing. */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.diet_plans.portion",
      undefined,
      { http: "GET", query: parsed.data },
    );
    const res = apiSuccess(mapPortion(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
