import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";
import { mapSessionRequest } from "@/lib/session-requests";

/**
 * One status change on a request (`session_request.work`), answered with the request as a
 * list row so the screen can replace it. Needs the browser's Idempotency-Key. A request that
 * is no longer open is 409 `session_request_not_open` with its status; out of scope is 404.
 */
export async function changeRequest(
  request: Request,
  endpoint: string,
  body: Record<string, unknown>,
) {
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  try {
    const { data, finish } = await staffCall<unknown>(endpoint, body, {
      idempotencyKey: key,
    });
    return finish(apiSuccess(mapSessionRequest(data)));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}

export const validRequestId = (id: string | undefined): id is string =>
  !!id && id.length <= 140;
