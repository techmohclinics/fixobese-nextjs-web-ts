import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { commentInputSchema } from "@/lib/patient/comments";
import { mapAddedComment, mapFeed } from "@/lib/patient/erp-comments";

/** A refusal the page can act on; anything else goes through the shared mapper. */
function refuse(error: unknown) {
  if (error instanceof Response) return error;
  if (isV1Error(error)) {
    // No `comment.view` / `comment.add`: the section is left out, not an error.
    if (error.code === "FORBIDDEN") return apiFailure("not_available", 404);
    if (error.code === "OUT_OF_SCOPE") return apiFailure("not_found", 404);
    if (error.code === "VALIDATION_ERROR")
      return apiFailure("validation_error", 422);
  }
  if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
  return failFromError(error);
}

/**
 * GET: the first page of the comment thread and of the activity timeline. With `section`
 * (`comments` or `activity`) and `before` (the cursor the last page gave) it returns the
 * following page of that list only; the other list comes back empty.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const search = new URL(request.url).searchParams;
  const section = search.get("section");
  const before = search.get("before");
  if (section !== null && section !== "comments" && section !== "activity")
    return apiFailure("validation_error", 422);
  if (section !== null && !before) return apiFailure("validation_error", 422);
  const query = (own: boolean) => ({
    patient: id,
    ...(own && before ? { before } : {}),
  });
  const empty = { comments: [], next: null };
  const emptyActivity = { entries: [], next: null };
  try {
    const comments =
      section === "activity"
        ? { data: empty, finish: undefined }
        : await staffCall<unknown>("portal.patient.comments", undefined, {
            http: "GET",
            query: query(section === "comments"),
          });
    const activity =
      section === "comments"
        ? { data: emptyActivity, finish: undefined }
        : await staffCall<unknown>("portal.patient.activity", undefined, {
            http: "GET",
            query: query(section === "activity"),
          });
    const res = apiSuccess(mapFeed(comments.data, activity.data));
    res.headers.set("Cache-Control", "no-store");
    const finish = (activity.finish ?? comments.finish) as
      ((r: Response) => Response) | undefined;
    return finish ? finish(res) : res;
  } catch (error) {
    return refuse(error);
  }
}

/** POST: add a comment. A retry with the same Idempotency-Key adds no second one. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  const parsed = commentInputSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  const { id } = await params;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.patient.add_comment",
      { patient: id, text: parsed.data.text },
      { idempotencyKey: key },
    );
    return finish(apiSuccess(mapAddedComment(data)));
  } catch (error) {
    return refuse(error);
  }
}
