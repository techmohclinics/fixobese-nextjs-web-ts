import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";

export const RENAME_MAX = 60;
export const REMOVE_REASONS = [
  "Duplicate",
  "Wrong patient",
  "Not readable",
  "Other",
] as const;
export type RemoveReason = (typeof REMOVE_REASONS)[number];
/** The ERP's limit on the free text of "Other" (the task proposed 140). */
export const REASON_TEXT_MAX = 300;

/**
 * One `portal.records.*` write (`document.manage`). The ERP's own text is never passed on:
 * a refused field comes back as its name only, an out-of-scope or unknown document is the
 * same 404. `key` is the browser's Idempotency-Key for delete and remove.
 */
export async function recordWrite(
  endpoint: string,
  body: Record<string, unknown>,
  map: (data: unknown) => unknown,
  key?: string,
) {
  try {
    const { data, finish } = await staffCall<unknown>(endpoint, body, {
      ...(key ? { idempotencyKey: key } : {}),
    });
    return finish(apiSuccess(map(data)));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}

export const validDocument = (id: string | undefined): id is string =>
  !!id && id.length <= 140;
