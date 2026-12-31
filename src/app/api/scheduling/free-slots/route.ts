import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { mapFreeSlots } from "@/lib/appointments";
import { failScheduling } from "@/lib/scheduling-errors";

const id = z.string().min(1).max(140);
const query = z.object({
  clinic: id,
  practitioner: id,
  type: id,
  mode: z.enum(["in_person", "online"]),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  patient: id.optional(),
});

/**
 * GET /api/scheduling/free-slots (`portal.scheduling.free_slots`, `appointment.book`): the
 * practitioner's times for one day, taken and past ones marked not free.
 */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  const q = parsed.data;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.free_slots",
      undefined,
      {
        http: "GET",
        query: {
          clinic: q.clinic,
          practitioner: q.practitioner,
          appointment_type: q.type,
          mode: q.mode,
          day: q.day,
          patient: q.patient,
        },
      },
    );
    const res = apiSuccess(mapFreeSlots(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
