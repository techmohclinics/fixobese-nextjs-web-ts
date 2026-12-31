import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  mapCreatedPatient,
  mapCreateFieldErrors,
  newPatientInputSchema,
  toErpNewPatient,
} from "@/lib/patient/erp-new-patient";
import {
  mapPatientList,
  patientListQuerySchema,
} from "@/lib/patient/erp-patients";

/**
 * GET /api/patients?chip&activityPlan&search&page&pageSize (portal.patient.patients).
 * Any other parameter (clinic, role, userId...) is dropped: scope is the server's call.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const parsed = patientListQuerySchema.safeParse({
    chip: params.get("chip") ?? undefined,
    activityPlan: params.get("activityPlan") ?? undefined,
    search: params.get("search") ?? undefined,
    sort: params.get("sort") ?? undefined,
    page: params.get("page") ?? undefined,
    pageSize: params.get("pageSize") ?? undefined,
  });
  if (!parsed.success) return apiFailure("validation_error", 422);
  const q = parsed.data;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.patient.patients",
      undefined,
      {
        http: "GET",
        query: {
          chip: q.chip,
          activity_plan: q.activityPlan === "all" ? undefined : q.activityPlan,
          search: q.search || undefined,
          sort: q.sort === "updated" ? undefined : q.sort,
          page: q.page,
          page_size: q.pageSize,
        },
      },
    );
    const res = apiSuccess(mapPatientList(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}

/**
 * POST /api/patients (portal.patient.create): add a walk-in patient. Needs an
 * Idempotency-Key so a retry after a lost answer returns the same patient and sends no
 * second link. The ERP checks the capability and that the clinic is the user's own.
 */
export async function POST(request: Request) {
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  const parsed = newPatientInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("invalid_request", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.patient.create",
      toErpNewPatient(parsed.data),
      { idempotencyKey: key },
    );
    const res = apiSuccess(mapCreatedPatient(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error)) {
      if (error.code === "OUT_OF_SCOPE") return apiFailure("out_of_scope", 403);
      if (error.code === "VALIDATION_ERROR" && error.fields)
        return apiFailure("validation_error", 422, {
          details: { fields: mapCreateFieldErrors(error.fields) },
        });
    }
    return failFromError(error);
  }
}
