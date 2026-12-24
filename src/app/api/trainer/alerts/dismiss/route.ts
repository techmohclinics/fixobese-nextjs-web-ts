import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { dismissInput } from "@/lib/trainer/alerts";

/**
 * POST /api/trainer/alerts/dismiss (`trainer.dismiss_trainer_alert`): dismiss one alert for the
 * signed-in trainer, by the patient, kind and key the list gave. Needs an Idempotency-Key. An
 * alert that is not about this trainer's patient, or has changed, is the same 404.
 */
export async function POST(request: Request) {
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  const parsed = dismissInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { finish } = await staffCall<unknown>(
      "portal.trainer.dismiss_trainer_alert",
      parsed.data,
      { idempotencyKey: key },
    );
    return finish(apiSuccess({ dismissed: true }));
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error) && ["OUT_OF_SCOPE", "NOT_FOUND"].includes(error.code))
      return apiFailure("not_found", 404);
    return failFromError(error);
  }
}
