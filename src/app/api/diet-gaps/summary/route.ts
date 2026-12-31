import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { mapSummary } from "@/lib/diet-tracking/types";

const query = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

/**
 * GET /api/diet-gaps/summary?page&pageSize (`portal.diet_tracking.gaps`, capability `diet_gaps.view`):
 * the Counsellor's monthly view, the Active patients without a dietitian consult over the 30 days
 * ending yesterday. The same row shape as Diet tracking; the ERP does the counting and the scope.
 */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.diet_tracking.gaps",
      undefined,
      {
        http: "GET",
        query: { page: parsed.data.page, page_size: parsed.data.pageSize },
      },
    );
    const res = apiSuccess(mapSummary(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
