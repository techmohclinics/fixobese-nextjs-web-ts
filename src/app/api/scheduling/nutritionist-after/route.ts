import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { mapNutritionistAfter } from "@/lib/booking";
import { failScheduling } from "@/lib/scheduling-errors";

const id = z.string().min(1).max(140);
const query = z.object({
  clinic: id,
  practitioner: id,
  type: id,
  nutritionistType: id,
  mode: z.enum(["in_person", "online"]),
  startsAt: z.string().datetime(),
});

/**
 * GET /api/scheduling/nutritionist-after (`portal.scheduling.nutritionist_after`,
 * `appointment.book`): which dietitian would follow the doctor at this time. A preview only.
 */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  const q = parsed.data;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.nutritionist_after",
      undefined,
      {
        http: "GET",
        query: {
          clinic: q.clinic,
          practitioner: q.practitioner,
          appointment_type: q.type,
          nutritionist_type: q.nutritionistType,
          mode: q.mode,
          starts_at: q.startsAt,
        },
      },
    );
    const res = apiSuccess(mapNutritionistAfter(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
