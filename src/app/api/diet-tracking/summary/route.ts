import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { mapSummary } from "@/lib/diet-tracking/types";

const query = z.object({
  days: z.coerce
    .number()
    .int()
    .refine((n) => [7, 15, 30].includes(n))
    .default(15),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

/** GET /api/diet-tracking/summary?days&page&pageSize: the dietitian's patients over 7, 15 or 30 days (the ERP decides who). */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.diet_tracking.summary",
      undefined,
      {
        http: "GET",
        query: {
          days: parsed.data.days,
          page: parsed.data.page,
          page_size: parsed.data.pageSize,
        },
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
