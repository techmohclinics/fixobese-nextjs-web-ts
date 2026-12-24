import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { mapPlanList } from "@/lib/diet-plans/types";

const query = z.object({
  status: z.enum(["all", "not_set", "draft", "published"]).default("all"),
  search: z.string().max(140).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

/** GET /api/diet-plans?status&search&page&pageSize: the dietitian's consult patients and their plan status (`diet_plans.plans`, `diet_plan.edit`). */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  const { status, search, page, pageSize } = parsed.data;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.diet_plans.plans",
      undefined,
      {
        http: "GET",
        query: {
          status,
          page,
          page_size: pageSize,
          ...(search?.trim() ? { search: search.trim() } : {}),
        },
      },
    );
    const res = apiSuccess(mapPlanList(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
