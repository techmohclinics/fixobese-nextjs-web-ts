import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { checkReading } from "@/lib/patient/reading";

const input = z.object({
  kind: z.enum(["body_fat", "muscle_mass"]),
  value: z.number(),
});

/**
 * POST /api/patients/<id>/readings: record a body-fat or muscle-mass reading
 * (`portal.health.record_body_comp`). The ERP stamps today's date and the source
 * "clinic", and ignores nothing else: only `kind`, `patient` and `value` are sent.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!id || id.length > 140 || !parsed.success)
    return apiFailure("validation_error", 422);
  const check = checkReading(parsed.data.kind, String(parsed.data.value));
  if (!check.ok) return apiFailure("validation_error", 422);
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("validation_error", 422);
  try {
    const { finish } = await staffCall<unknown>(
      "portal.health.record_body_comp",
      { kind: parsed.data.kind, patient: id, value: parsed.data.value },
      { idempotencyKey: key },
    );
    return finish(apiSuccess({ recorded: true }));
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("not_found", 404);
    return failFromError(error);
  }
}
