import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { mapFoodSearch } from "@/lib/diet-plans/foods";

const query = z.object({
  q: z.string().max(100),
  page: z.coerce.number().int().min(1).max(50).default(1),
});

/** GET /api/foods/search?q&page: the nutrition provider's foods for the plan builder (`foods.search`, `diet_plan.edit`). Under two characters the ERP answers an empty list. */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.foods.search",
      undefined,
      { http: "GET", query: { q: parsed.data.q, page: parsed.data.page } },
    );
    const res = apiSuccess(mapFoodSearch(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
