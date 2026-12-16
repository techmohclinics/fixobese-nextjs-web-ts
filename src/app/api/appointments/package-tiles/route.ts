import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { mapPackageTiles } from "@/lib/package-tiles";
import { failScheduling } from "@/lib/scheduling-errors";

const query = z.object({ patient: z.string().min(1).max(140) });

/**
 * GET /api/appointments/package-tiles?patient= (`portal.scheduling.package_tiles`,
 * `appointment.book`): Step 2 of Book appointment, the package and four tiles with what is
 * left. A forecast only: `book` decides. Patients of other clinics (the `mobile` lookup) are
 * not reached from here.
 */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.scheduling.package_tiles",
      undefined,
      { http: "GET", query: { patient: parsed.data.patient } },
    );
    const res = apiSuccess(mapPackageTiles(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
