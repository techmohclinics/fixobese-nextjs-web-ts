import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import {
  mapPatientList,
  patientListQuerySchema,
} from "@/lib/patient/erp-patients";

/**
 * GET /api/patients?chip&search&page&pageSize (portal.patient.patients).
 * Any other parameter (clinic, role, userId...) is dropped: scope is the server's call.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const parsed = patientListQuerySchema.safeParse({
    chip: params.get("chip") ?? undefined,
    search: params.get("search") ?? undefined,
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
          search: q.search || undefined,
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
