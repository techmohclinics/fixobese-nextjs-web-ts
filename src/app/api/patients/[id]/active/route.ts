import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";

const input = z.object({ active: z.boolean() });
const result = z.object({ id: z.string(), is_active: z.boolean() });

/**
 * POST /api/patients/<id>/active: mark a patient active or inactive for lists and filters
 * (`portal.patient.set_active`, capability `patient.set_active`). Sending the current state
 * changes nothing, so no Idempotency-Key is needed. The ERP checks scope and capability.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!id || id.length > 140 || !parsed.success)
    return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.patient.set_active",
      { patient: id, active: parsed.data.active },
    );
    const done = result.parse(data);
    const res = apiSuccess({ id: done.id, active: done.is_active });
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
