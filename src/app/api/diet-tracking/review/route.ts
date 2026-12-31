import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { mapReview } from "@/lib/diet-tracking/types";

const query = z.object({
  patient: z.string().min(1).max(140),
  days: z.coerce
    .number()
    .int()
    .refine((n) => [7, 15, 30].includes(n))
    .default(15),
});

/** GET /api/diet-tracking/review?patient&days: one patient's tiles, charts and daily log. */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.diet_tracking.review",
      undefined,
      {
        http: "GET",
        query: { patient: parsed.data.patient, days: parsed.data.days },
      },
    );
    const res = apiSuccess(mapReview(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
