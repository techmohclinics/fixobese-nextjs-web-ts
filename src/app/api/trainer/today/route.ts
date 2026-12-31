import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { mapToday } from "@/lib/trainer/today";

/** GET /api/trainer/today (`trainer.trainer_today`, `trainer_home.view`): the signed-in trainer's patients with exercises planned today. The ERP decides who is listed. */
export async function GET() {
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.trainer.trainer_today",
      undefined,
      { http: "GET" },
    );
    const res = apiSuccess(mapToday(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
