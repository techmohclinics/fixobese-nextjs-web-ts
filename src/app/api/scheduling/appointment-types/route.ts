import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { BOOK_SERVICES, mapAppointmentTypes } from "@/lib/booking";
import { failScheduling } from "@/lib/scheduling-errors";

const query = z.object({ service: z.enum(BOOK_SERVICES).optional() });

/**
 * GET /api/scheduling/appointment-types?service (`portal.scheduling.appointment_types`,
 * `appointment.book`): Step 4's types. Site-wide masters, not per clinic; `service` keeps
 * the ones `book` takes for that service's practitioners.
 */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.appointment_types",
      undefined,
      { http: "GET", query: { service: parsed.data.service } },
    );
    const res = apiSuccess({ appointmentTypes: mapAppointmentTypes(data) });
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
