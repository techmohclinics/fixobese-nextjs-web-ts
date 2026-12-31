import "server-only";

import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";

/**
 * One ERP call for the plan builder. A patient or plan out of reach is the same 404 as an
 * unknown one. `fields` (the ERP's own names for what is wrong) pass on with the lower-case
 * code; the screen words them from labels, never from the ERP's text.
 */
export async function planCall(
  endpoint: string,
  map: (data: unknown) => unknown,
  options: {
    body?: unknown;
    query?: Record<string, string>;
    idempotencyKey?: string | null;
  } = {},
) {
  try {
    const { data, finish } = await staffCall<unknown>(endpoint, options.body, {
      ...(options.query ? { http: "GET" as const, query: options.query } : {}),
      ...(options.idempotencyKey
        ? { idempotencyKey: options.idempotencyKey }
        : {}),
    });
    const res = apiSuccess(map(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("not_found", 404);
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
