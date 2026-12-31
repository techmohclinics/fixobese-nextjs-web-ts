import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  mapPatientTargets,
  mapSaved,
  saveInput,
} from "@/lib/diet-tracking/macro";

type Ctx = { params: Promise<{ id: string }> };

function fail(error: unknown) {
  if (error instanceof Response) return error;
  if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
  if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
    return apiFailure("not_found", 404);
  return failFromError(error);
}

/** GET /api/patients/<id>/macro-targets: today's targets, the history and whether a dietitian consult allows saving (`nutrition.macro_targets`). */
export async function GET(_request: Request, { params }: Ctx) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.nutrition.macro_targets",
      undefined,
      { http: "GET", query: { patient: id } },
    );
    const res = apiSuccess(mapPatientTargets(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    return fail(error);
  }
}

/**
 * POST /api/patients/<id>/macro-targets: save today's five targets (`nutrition.save_macro_targets`,
 * `macro_target.edit`). The ERP checks scope, the dietitian-consult rule and the ranges, and
 * answers with the field it refused. A second save on the same day replaces the first, so no
 * Idempotency-Key is needed.
 */
export async function POST(request: Request, { params }: Ctx) {
  const { id } = await params;
  const parsed = saveInput.safeParse(await request.json().catch(() => null));
  if (!id || id.length > 140 || !parsed.success)
    return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.nutrition.save_macro_targets",
      { patient: id, ...parsed.data },
    );
    const res = apiSuccess(mapSaved(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    return fail(error);
  }
}
