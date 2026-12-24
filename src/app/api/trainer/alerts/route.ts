import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { mapAlerts } from "@/lib/trainer/alerts";

/** GET /api/trainer/alerts (`trainer.trainer_alerts`, `trainer_home.view`): the trainer's open alerts. Dismissed ones are already left out by the ERP. */
export async function GET() {
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.trainer.trainer_alerts",
      undefined,
      { http: "GET" },
    );
    const res = apiSuccess(mapAlerts(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
