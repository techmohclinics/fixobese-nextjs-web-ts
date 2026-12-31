import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failScheduling } from "@/lib/scheduling-errors";

const answer = z.object({
  categories: z.array(
    z.object({ category: z.string(), types: z.array(z.string()) }),
  ),
  formats: z.array(z.string()),
  max_mb: z.number(),
});

/**
 * GET /api/records/upload-options (`portal.records.upload_options`, `document.upload`): each
 * category's active document types (the type's name is its id), the allowed formats and the
 * largest file. Read when a dialog opens; the Move dialog uses the types.
 */
export async function GET() {
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.records.upload_options",
      undefined,
      { http: "GET" },
    );
    const d = answer.parse(data);
    const res = apiSuccess({
      categories: d.categories,
      formats: d.formats,
      maxMb: d.max_mb,
    });
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failScheduling(error);
  }
}
