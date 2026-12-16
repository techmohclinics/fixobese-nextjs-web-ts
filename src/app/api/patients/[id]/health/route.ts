import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  BODY_COMP_KINDS,
  checkMeasurement,
  healthRecordInput,
  mapHealthData,
} from "@/lib/patient/health-data";

/**
 * GET /api/patients/<id>/health: the five measurements with their last six readings
 * (`portal.health.summary`, capability `patient.view`). Unknown and out-of-scope patients
 * answer the same 404.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.health.summary",
      undefined,
      { http: "GET", query: { patient: id } },
    );
    const res = apiSuccess({ items: mapHealthData(data) });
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

/**
 * POST /api/patients/<id>/health: record one reading, dated today by the ERP, source clinic.
 * Weight, waist and height go to `portal.health.record` (`measurement.record`); body fat and
 * muscle mass to `portal.health.record_body_comp` (`measurement.record_body_comp`). Needs an
 * Idempotency-Key. Nothing else is sent: the ERP refuses a unit or a date.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsed = healthRecordInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!id || id.length > 140 || !parsed.success)
    return apiFailure("validation_error", 422);
  const { kind, value } = parsed.data;
  if (!checkMeasurement(kind, String(value)).ok)
    return apiFailure("validation_error", 422);
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  try {
    const { finish } = await staffCall<unknown>(
      BODY_COMP_KINDS.includes(kind)
        ? "portal.health.record_body_comp"
        : "portal.health.record",
      { kind, patient: id, value },
      { idempotencyKey: key },
    );
    return finish(apiSuccess({ recorded: true }));
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error)) {
      if (error.code === "OUT_OF_SCOPE") return apiFailure("not_found", 404);
      if (error.code === "VALIDATION_ERROR" && error.fields)
        return apiFailure("validation_error", 422, {
          details: { fields: { value: "range" } },
        });
    }
    return failFromError(error);
  }
}
