import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";
import { APPT_SERVICES, APPT_TABS, mapAppointments } from "@/lib/appointments";

const query = z.object({
  tab: z.enum(APPT_TABS).default("upcoming"),
  service: z.enum(APPT_SERVICES).default("all"),
  clinic: z.string().min(1).max(140).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  // The ERP's page size is 1 to 100; the list's larger sizes are cut to it.
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .default(25)
    .transform((n) => Math.min(n, 100)),
});

/**
 * GET /api/appointments?tab&service&clinic&page&pageSize (`portal.scheduling.appointments`,
 * `appointment.view`). `clinic` only narrows; the ERP decides which visits the user may see.
 */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  const q = parsed.data;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.appointments",
      undefined,
      {
        http: "GET",
        query: {
          tab: q.tab,
          service: q.service,
          clinic: q.clinic,
          page: q.page,
          page_size: q.pageSize,
        },
      },
    );
    const res = apiSuccess(mapAppointments(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
