import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";
import { mapCallbackDetail } from "@/lib/callbacks";

/**
 * GET /api/callbacks/<id> (`portal.scheduling.callback_details`, `callback.work`): the
 * request with its logged calls. A missing request and another clinic's are the same 404.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.callback_details",
      undefined,
      { http: "GET", query: { callback_id: id } },
    );
    const res = apiSuccess(mapCallbackDetail(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
