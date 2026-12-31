import "server-only";

import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";

/**
 * A signed-in, read-only ERP call about one patient, answered as a route response.
 * Out-of-scope and unknown patients give the same 404, a response that does not
 * match the schema gives 503 with no data, and nothing is cached (SHR-011 AC-6, AC-10).
 */
export async function patientRead<T>(
  method: string,
  query: Record<string, string | number | undefined>,
  map: (data: unknown) => T,
) {
  try {
    const { data, finish } = await staffCall<unknown>(method, undefined, {
      http: "GET",
      query,
    });
    const res = apiSuccess(map(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (
      isV1Error(error) &&
      (error.code === "OUT_OF_SCOPE" || error.code === "NOT_FOUND")
    )
      return apiFailure("not_found", 404);
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
