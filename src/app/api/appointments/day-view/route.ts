import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { mapDayView } from "@/lib/appointments";
import { failScheduling } from "@/lib/scheduling-errors";

const query = z.object({
  clinic: z.string().min(1).max(140).optional(),
  day: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

/**
 * GET /api/appointments/day-view?clinic&day (`portal.scheduling.day_view`, `appointment.book`):
 * the clinic's next open days and one column per practitioner for the chosen day. A clinic
 * outside the user's scope is the same 404 as an unknown one.
 */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.day_view",
      undefined,
      {
        http: "GET",
        query: { clinic: parsed.data.clinic, day: parsed.data.day },
      },
    );
    const res = apiSuccess(mapDayView(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
