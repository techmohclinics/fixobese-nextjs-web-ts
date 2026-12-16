import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";

const answer = z.object({
  choices: z.array(z.object({ trainer: z.string(), name: z.string() })),
});

/**
 * GET /api/patients/<id>/trainer/options (`portal.activity.trainer_options`, `trainer.assign`):
 * the active personal trainers of the patient's clinic, by name. A patient with no clinic
 * gets an empty list. Out of scope is a 404.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.activity.trainer_options",
      undefined,
      { http: "GET", query: { patient: id } },
    );
    const res = apiSuccess({
      choices: answer
        .parse(data)
        .choices.map((c) => ({ id: c.trainer, name: c.name })),
    });
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("not_found", 404);
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
