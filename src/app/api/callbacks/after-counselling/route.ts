import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapAfterCounselling } from "@/lib/after-counselling";

const query = z.object({
  clinic: z.string().min(1).max(140).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

/**
 * GET /api/callbacks/after-counselling (`portal.scheduling.after_counselling`; the ERP
 * needs `callback.work` and `appointment.book`): patients with a completed counselling
 * session and no visit with the doctor or dietitian yet, newest session first. Without
 * `appointment.book` the ERP answers 403 (the card is then hidden); a clinic outside the
 * user's scope is a 404.
 */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  const q = parsed.data;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.after_counselling",
      undefined,
      {
        http: "GET",
        query: { clinic: q.clinic, page: q.page, page_size: q.pageSize },
      },
    );
    const res = apiSuccess(mapAfterCounselling(data));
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
