import { NextResponse } from "next/server";
import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  addDurationSchema,
  mapDuration,
  mapDurations,
} from "@/lib/masters/erp-durations";

/** GET /api/masters/durations: every duration (no paging or search in the ERP). */
export async function GET() {
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.masters.durations",
      undefined,
      { http: "GET" },
    );
    const res = apiSuccess(mapDurations(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}

/** POST /api/masters/durations: add only; a duration cannot be edited. */
export async function POST(request: Request) {
  const parsed = addDurationSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("invalid_request", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.masters.add_duration",
      parsed.data,
    );
    return finish(apiSuccess(mapDuration(data)));
  } catch (error) {
    if (error instanceof Response) return error;
    if (
      isV1Error(error) &&
      error.code === "VALIDATION_ERROR" &&
      error.fields?.number
    )
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "validation_error",
            kind: "validation",
            fieldErrors: { number: [error.fields.number] },
          },
        },
        { status: 422 },
      );
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
