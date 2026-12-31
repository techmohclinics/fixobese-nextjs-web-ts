import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapPatientTrainer } from "@/lib/patient/trainer";
import { failScheduling } from "@/lib/scheduling-errors";

const body = z.object({
  trainer: z.string().min(1).max(140),
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** false = end the plan running today (B21). Default true: keep it. */
  keepPlan: z.boolean().optional(),
});

/**
 * POST /api/patients/<id>/trainer/assign (`portal.activity.assign_trainer`, `trainer.assign`):
 * assigns or changes the personal trainer from a date (today or later). `keep_plan` false ends the
 * published plan running today (reason "Gym trainer changed"); a plan queued to start later is kept. A refused date, patient or trainer
 * is 422 `validation_error` with the field names in `details.fields` (the first failure only).
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.activity.assign_trainer",
      {
        patient: id,
        trainer: parsed.data.trainer,
        effective_from: parsed.data.effectiveFrom,
        keep_plan: parsed.data.keepPlan ?? true,
      },
    );
    return finish(apiSuccess(mapPatientTrainer(data)));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("not_found", 404);
    return failScheduling(error);
  }
}
