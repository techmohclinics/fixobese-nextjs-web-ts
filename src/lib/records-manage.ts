import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";

export {
  REASON_TEXT_MAX,
  REMOVE_REASONS,
  RENAME_MAX,
  type RemoveReason,
} from "@/lib/records-manage-rules";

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
