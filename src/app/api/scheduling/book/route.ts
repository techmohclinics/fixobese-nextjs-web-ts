import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { mapBooked } from "@/lib/booking";
import { failScheduling } from "@/lib/scheduling-errors";

const id = z.string().min(1).max(140);
const body = z.object({
  patient: id,
  clinic: id,
  practitioner: id,
  appointmentType: id,
  mode: z.enum(["in_person", "online"]),
  /** Exactly as `free_slots` gave it (UTC, `Z`). */
  startsAt: z.string().datetime(),
  /** The dietitian's appointment type: books the dietitian right after an endocrinologist. */
  nutritionistType: id.optional(),
});

/**
 * POST /api/scheduling/book (`portal.scheduling.book`, `appointment.book`): one Idempotency-Key
 * per attempt, so a retry after a timeout never books twice. The ERP decides everything
 * (slot, visits left, scope); a refusal reaches the browser as a stable code.
 */
export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("invalid_request", 400);
  const b = parsed.data;
  const key = request.headers.get("Idempotency-Key") ?? undefined;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.book",
      {
        patient: b.patient,
        clinic: b.clinic,
        practitioner: b.practitioner,
        appointment_type: b.appointmentType,
        mode: b.mode,
        starts_at: b.startsAt,
        ...(b.nutritionistType
          ? { nutritionist_type: b.nutritionistType }
          : {}),
      },
      { idempotencyKey: key },
    );
    return finish(apiSuccess(mapBooked(data)));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
