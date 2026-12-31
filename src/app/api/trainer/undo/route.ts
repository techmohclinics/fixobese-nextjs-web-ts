import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapMarkedRow, undoInput } from "@/lib/trainer/marking";

/**
 * POST /api/trainer/undo (`portal.exercise_logs.undo_marking`, `exercise.mark_done`): remove the
 * signed-in trainer's own marking, until the end of the day it was made (the ERP decides). Needs
 * an Idempotency-Key, a new one for each tap (undo toggles too). A retry with a new key after a
 * lost answer gets `not_marked`, which the screen treats as done. The answer is the row with
 * `marking` empty.
 */
export async function POST(request: Request) {
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  const parsed = undoInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.exercise_logs.undo_marking",
      parsed.data,
      { idempotencyKey: key },
    );
    return finish(apiSuccess(mapMarkedRow(data)));
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("not_found", 404);
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
