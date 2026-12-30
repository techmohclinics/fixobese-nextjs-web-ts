import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";
import { mapPackageView } from "@/lib/patient/package";

/**
 * One call to a `portal.patient_packages.*` endpoint answered with the refreshed card.
 * An out-of-scope or unknown patient is 404, a refused field is 422 with the field names
 * only, a stale end date is 409 `conflict`. Nothing is cached.
 */
export async function packageCall(
  endpoint: string,
  http: "GET" | "POST",
  payload: Record<string, unknown>,
  map: (data: unknown) => unknown = mapPackageView,
  idempotencyKey?: string,
) {
  try {
    const { data, finish } = await staffCall<unknown>(
      endpoint,
      http === "POST" ? payload : undefined,
      http === "GET"
        ? {
            http,
            query: payload as Record<string, string | number | undefined>,
          }
        : idempotencyKey
          ? { idempotencyKey }
          : undefined,
    );
    const res = apiSuccess(map(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}

export const validId = (id: string | undefined): id is string =>
  !!id && id.length <= 140;
