import "server-only";

import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import {
  IMAGE_MIME,
  MAX_IMAGE_BYTES,
} from "@/lib/trainer/exercise-library";

const upload = z.object({
  upload_url: z.string().url(),
  method: z.string(),
  headers: z.record(z.string(), z.string()),
  ticket: z.string(),
});

/**
 * POST /api/trainer/exercises/image (multipart `file`; `exercise_image_upload`, `exercise.add`):
 * asks the ERP for an upload link, sends the file's bytes to it from here (so the browser never
 * talks to the file store) and returns the ticket to send with "+ New exercise". Nothing is
 * saved until the exercise is.
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return apiFailure("invalid_request", 400);
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!IMAGE_MIME[ext]) return apiFailure("invalid_request", 400);
  if (file.size < 1 || file.size > MAX_IMAGE_BYTES)
    return apiFailure("invalid_request", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.activity_masters.exercise_image_upload",
      { file_name: file.name.slice(0, 140), size: file.size },
    );
    const target = upload.parse(data);
    const put = await fetch(target.upload_url, {
      method: target.method,
      headers: target.headers,
      body: new Uint8Array(await file.arrayBuffer()),
    });
    if (!put.ok) return apiFailure("unavailable", 503);
    return finish(apiSuccess({ ticket: target.ticket }));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
