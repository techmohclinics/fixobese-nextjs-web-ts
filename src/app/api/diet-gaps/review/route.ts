import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { mapReview } from "@/lib/diet-tracking/types";

const query = z.object({ patient: z.string().min(1).max(140) });

/**
 * GET /api/diet-gaps/review?patient (`portal.diet_tracking.gaps_review`, capability `diet_gaps.view`):
 * one patient's 30-day panel, charts and daily log against the guide. A patient who is not active
 * or has had a consult is 404 (the screen says so); one outside the caller's clinics is 404 too.
 */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.diet_tracking.gaps_review",
      undefined,
      { http: "GET", query: { patient: parsed.data.patient } },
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
