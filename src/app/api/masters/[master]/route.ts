import { NextResponse } from "next/server";
import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  MASTERS,
  isMasterSlug,
  mapMasterRow,
  mapMasterRows,
  saveInputSchema,
  toSaveBody,
} from "@/lib/masters/erp-masters";

type Ctx = { params: Promise<{ master: string }> };

/** GET /api/masters/<master>: every record (the ERP does not page or search). */
export async function GET(_request: Request, { params }: Ctx) {
  const { master } = await params;
  if (!isMasterSlug(master)) return apiFailure("not_found", 404);
  const config = MASTERS[master];
  try {
    const { data, finish } = await staffCall<unknown>(config.list, undefined, {
      http: "GET",
    });
    const res = apiSuccess(mapMasterRows(config, data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}

/**
 * POST /api/masters/<master>: add (no id) or edit (id + the `modified` from the
 * list). The actor is the signed-in user; the browser never sends one.
 */
export async function POST(request: Request, { params }: Ctx) {
  const { master } = await params;
  if (!isMasterSlug(master)) return apiFailure("not_found", 404);
  const config = MASTERS[master];
  const parsed = saveInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("invalid_request", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      config.save,
      toSaveBody(config, parsed.data),
    );
    return finish(apiSuccess(mapMasterRow(config, data)));
  } catch (error) {
    if (error instanceof Response) return error;
    if (isV1Error(error)) {
      if (error.code === "VALIDATION_ERROR" && error.fields) {
        const fieldErrors: Record<string, string[]> = {};
        for (const [field, message] of Object.entries(error.fields))
          fieldErrors[field === config.nameField ? "name" : field] = [message];
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "validation_error",
              kind: "validation",
              fieldErrors,
            },
          },
          { status: 422 },
        );
      }
      if (error.code === "NOT_FOUND") return apiFailure("not_found", 404);
      if (error.code === "CONFLICT") return apiFailure("conflict", 409);
    }
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
