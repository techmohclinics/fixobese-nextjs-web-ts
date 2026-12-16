import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapWellbeingHistory } from "@/lib/patient/wellbeing-history";

/**
 * GET /api/patients/<id>/wellbeing: the last ten wellbeing logs
 * (`portal.wellbeing.history`, capability `wellbeing.view`). Unknown and out-of-scope
 * patients answer the same 404; a user without the capability gets the ERP's 403.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.wellbeing.history",
      undefined,
      { http: "GET", query: { patient: id } },
    );
    const res = apiSuccess({ logs: mapWellbeingHistory(data) });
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
