import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";
import { REQUEST_STATUSES, mapSessionRequests } from "@/lib/session-requests";

const query = z.object({
  status: z.enum(REQUEST_STATUSES).default("pending"),
  clinic: z.string().min(1).max(140).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

/**
 * GET /api/session-requests (`portal.session_requests.session_requests`, `session_request.work`):
 * the personal trainer session requests of the user's clinics, newest first. The default
 * filter is New and Contacted. The ERP's scope decides what is returned.
 */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  const q = parsed.data;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.session_requests.session_requests",
      undefined,
      {
        http: "GET",
        query: {
          status: q.status,
          clinic: q.clinic,
          page: q.page,
          page_size: q.pageSize,
        },
      },
    );
    const res = apiSuccess(mapSessionRequests(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
