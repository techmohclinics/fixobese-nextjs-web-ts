import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";
import { END_NOTE_MAX, END_REASONS } from "@/lib/patient/plan-manage-rules";

const body = z.object({
  modified: z.string().min(1).max(40),
  reason: z.enum(END_REASONS),
  note: z.string().max(1000).nullish(),
});

/**
 * POST /api/workout-plans/<plan>/end {modified, reason, note?} (`portal.workout_plans.end_workout_plan`,
 * `workout_plan.end`): the plan ends today. The note goes only with "Other" (up to 200). Needs an
 * Idempotency-Key. A stale `modified` is a 409.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ plan: string }> },
) {
  const { plan } = await params;
  if (!plan || plan.length > 140) return apiFailure("not_found", 404);
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  const { modified, reason } = parsed.data;
  const note = parsed.data.note?.replace(/\s+/g, " ").trim() ?? "";
  if (reason === "Other" && (note === "" || note.length > END_NOTE_MAX))
    return apiFailure("validation_error", 422);
  try {
    const { finish } = await staffCall<unknown>(
      "portal.workout_plans.end_workout_plan",
      {
        plan,
        modified,
        reason,
        ...(reason === "Other" ? { note } : {}),
      },
      { idempotencyKey: key },
    );
    return finish(apiSuccess({ done: true }));
  } catch (error) {
    if (error instanceof Response) return error;
    return failScheduling(error);
  }
}
