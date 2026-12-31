import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import {
  dosageInput,
  mapDosages,
  toDosageBody,
} from "@/lib/masters/erp-records";
import { failMasterSave } from "@/lib/masters/route-helpers";

/** GET /api/masters/dosages: every dosage with its time rows and the slot the ERP computed. */
export async function GET() {
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.masters.dosages",
      undefined,
      {
        http: "GET",
      },
    );
    const res = apiSuccess(mapDosages(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}

/** POST /api/masters/dosages: add or edit; an edit replaces all time rows. */
export async function POST(request: Request) {
  const parsed = dosageInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("invalid_request", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.masters.save_dosage",
      toDosageBody(parsed.data),
    );
    return finish(apiSuccess(mapDosages({ dosages: [data] })[0]));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failMasterSave(error, { dosage: "name" });
  }
}
