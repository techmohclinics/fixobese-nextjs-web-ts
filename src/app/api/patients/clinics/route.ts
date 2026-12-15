import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";

const erpClinics = z.object({
  clinics: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      code: z.string().nullable().optional(),
      is_live: z.boolean(),
    }),
  ),
});

/**
 * GET /api/patients/clinics (portal.patient.clinics): the clinics this user may add a
 * patient to, for the Add patient form. The server decides; nothing is sent to it.
 */
export async function GET() {
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.patient.clinics",
      undefined,
      { http: "GET" },
    );
    const parsed = erpClinics.parse(data);
    const res = apiSuccess({
      clinics: parsed.clinics.map((c) => ({
        id: c.id,
        name: c.name,
        isLive: c.is_live,
      })),
    });
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
