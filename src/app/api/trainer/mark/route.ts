import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapMarkedRow, markInput } from "@/lib/trainer/marking";

/**
 * POST /api/trainer/mark (`portal.exercise_logs.mark_exercise`, `exercise.mark_done`): save one
 * exercise as marked by the signed-in trainer, with the sets sent or "as planned". The ERP
 * replaces the patient's marking, keeps theirs in the history, audits it and checks the
 * marking window. It has no Idempotency-Key: a repeat saves the same values again, so the
 * screen blocks a second tap while saving. The answer is the row as the day shows it.
 */
export async function POST(request: Request) {
  const parsed = markInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  const { asPlanned, sets, ...rest } = parsed.data;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.exercise_logs.mark_exercise",
      {
        ...rest,
        ...(asPlanned ? { as_planned: true } : { sets: sets ?? [] }),
      },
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
