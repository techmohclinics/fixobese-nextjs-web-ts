import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapBuilder } from "@/lib/diet-plans/types";

const day = z.enum(["all", "mon", "tue", "wed", "thu", "fri", "sat", "sun"]);
const item = z.union([
  // Kept as it is: the ERP keeps its stored values. The note is sent again or it is lost.
  z.object({ row: z.string().max(140), note: z.string().max(100).nullable() }),
  // New or changed: the ERP works the values out from the food, measure and quantity.
  z.object({
    food_id: z.string().min(1).max(140),
    measure: z.string().min(1).max(140),
    quantity: z.number().gt(0).max(1000),
    note: z.string().max(100).nullable(),
  }),
]);
const input = z.object({
  plan_name: z.string().max(60).nullable(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  same_every_day: z.boolean(),
  meal_times: z.record(z.string(), z.string()).nullable(),
  days: z
    .array(
      z.object({
        day,
        meals: z
          .array(
            z.object({
              meal: z.string().max(40),
              items: z.array(item).max(15),
            }),
          )
          .max(20),
      }),
    )
    .min(1)
    .max(7),
});

/**
 * POST /api/diet-plans/<patient>/draft: save the whole draft (`diet_plans.save_draft`,
 * `diet_plan.edit`). The ERP replaces the draft with what is sent (last save wins), checks
 * the consult rule, the start date and every food, and answers with the whole builder.
 * Needs an Idempotency-Key so a retry returns the first answer.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ patient: string }> },
) {
  const { patient } = await params;
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!patient || patient.length > 140 || !parsed.success)
    return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.diet_plans.save_draft",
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
