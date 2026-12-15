import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { guardApi } from "@/lib/auth/api-guard";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";

const clinicsSchema = z.object({
  clinics: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      code: z.string().nullish(),
      is_live: z.boolean(),
    }),
  ),
});

/**
 * GET /api/clinics: every clinic a Super-admin may use as the clinic context
 * (`portal.patient.clinics`, needs `patient.create`). Others use `me.clinics`.
 */
export async function GET() {
  const guard = await guardApi({
    portal: "admin",
    capability: "patient.create",
  });
  if ("response" in guard) return guard.response;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.patient.clinics",
      undefined,
      { http: "GET" },
    );
    const parsed = clinicsSchema.parse(data);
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
