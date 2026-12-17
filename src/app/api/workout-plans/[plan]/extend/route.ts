import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";
import { EXTEND_MAX, EXTEND_MIN } from "@/lib/patient/plan-manage-rules";

const body = z.object({
  modified: z.string().min(1).max(40),
  weeks: z.number().int().min(EXTEND_MIN).max(EXTEND_MAX),
});

/**
 * POST /api/workout-plans/<plan>/extend {modified, weeks} (`portal.workout_plans.extend_workout_plan`,
 * `workout_plan.edit`): adds 1 to 4 weeks (12 in all, the ERP decides). Needs an Idempotency-Key.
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
  try {
    const { finish } = await staffCall<unknown>(
      "portal.workout_plans.extend_workout_plan",
      { plan, modified: parsed.data.modified, weeks: parsed.data.weeks },
      { idempotencyKey: key },
    );
    return finish(apiSuccess({ done: true }));
  } catch (error) {
    if (error instanceof Response) return error;
    return failScheduling(error);
  }
}
