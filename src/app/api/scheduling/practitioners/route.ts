import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { BOOK_SERVICES, mapPractitioners } from "@/lib/booking";
import { failScheduling } from "@/lib/scheduling-errors";

const query = z.object({
  clinic: z.string().min(1).max(140),
  service: z.enum(BOOK_SERVICES).optional(),
  appointmentType: z.string().min(1).max(140).optional(),
  mode: z.enum(["in_person", "online"]).optional(),
  patient: z.string().min(1).max(140).optional(),
});

/**
 * GET /api/scheduling/practitioners?clinic&service&appointmentType&mode&patient
 * (`portal.scheduling.practitioners`, `appointment.book`): Step 3 of Book appointment.
 * `appointmentType` with `mode` adds each practitioner's first free day (one diary search
 * each, so send them only when it is shown).
 */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.practitioners",
      undefined,
      {
        http: "GET",
        query: {
          clinic: parsed.data.clinic,
          service: parsed.data.service,
          appointment_type: parsed.data.appointmentType,
          mode: parsed.data.mode,
          patient: parsed.data.patient,
        },
      },
    );
    const res = apiSuccess({ practitioners: mapPractitioners(data) });
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
