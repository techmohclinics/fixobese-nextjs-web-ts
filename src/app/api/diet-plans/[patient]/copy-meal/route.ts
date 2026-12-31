import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapBuilder } from "@/lib/diet-plans/types";
import { copyMealInput } from "@/lib/diet-plans/actions";
/**
 * POST /api/diet-plans/<patient>/copy-meal (`diet_plans.copy_meal`, `diet_plan.edit`). Add one meal's foods to the ticked meals of the saved draft. Needs an Idempotency-Key so a retry returns the first answer instead of repeating the action. Out of scope is the same 404 as an unknown patient. Answers with the whole builder.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ patient: string }> },
) {
  const { patient } = await params;
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  const parsed = copyMealInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!patient || patient.length > 140 || !parsed.success)
    return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.diet_plans.copy_meal",
      { patient, ...parsed.data },
      { idempotencyKey: key },
    );
    const res = apiSuccess(mapBuilder(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("not_found", 404);
    return failFromError(error);
  }
}
