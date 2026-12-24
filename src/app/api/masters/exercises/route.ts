import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { failMasterSave } from "@/lib/masters/route-helpers";
import {
  mapExerciseOptions,
  mapExercises,
  mapExercise1,
  exerciseInput,
  toExerciseBody,
} from "@/lib/masters/activity";

/** GET /api/masters/exercises: the exercise library, every record including inactive ones, no paging. */
export async function GET(request?: Request) {
  // The library's own filters go to the ERP, which searches and filters (TRN-012).
  const incoming = new URL(request?.url ?? "https://portal.test/").searchParams;
  const query: Record<string, string> = {};
  for (const [from, to] of [
    ["search", "search"],
    ["bodyPart", "body_part"],
    ["type", "type"],
    ["tracking", "tracking"],
  ] as const) {
    const v = incoming.get(from)?.trim();
    if (v) query[to] = v.slice(0, 1000);
  }
  try {
    // One after another so a token refresh happens once.
    const list = await staffCall<unknown>(
      "portal.activity_masters.exercises",
      undefined,
      { http: "GET", ...(Object.keys(query).length ? { query } : {}) },
    );
    const options = await staffCall<unknown>(
      "portal.activity_masters.exercise_options",
      undefined,
      { http: "GET" },
    );
    const res = apiSuccess({
      rows: mapExercises(list.data),
      options: mapExerciseOptions(options.data),
    });
    res.headers.set("Cache-Control", "no-store");
    return options.finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}

/**
 * POST /api/masters/exercises: add (no id) or save (id + modified) through `save_exercise`
 * (`masters.exercises`). The ERP checks every rule and names the field; a stale `modified`
 * is a 409. Nothing is deleted, only made inactive. No Idempotency-Key exists for it.
 */
export async function POST(request: Request) {
  const parsed = exerciseInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("invalid_request", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.activity_masters.save_exercise",
      toExerciseBody(parsed.data),
    );
    return finish(apiSuccess(mapExercise1(data)));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("forbidden", 403);
    return failMasterSave(error, {
      exercise: "name",
      body_part: "bodyPart",
      default_sets: "sets",
      default_reps: "reps",
      default_weight: "weight",
      default_duration: "duration",
      video_url: "video",
      shown_to_patients: "shown",
    });
  }
}
