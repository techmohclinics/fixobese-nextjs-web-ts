import { z } from "zod";
import { apiFailure } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { mapRecord, recordSchema } from "@/lib/records";

const body = z.object({ mode: z.enum(["view", "download"]) });
const opened = z.object({
  document: recordSchema,
  file_name: z.string(),
  url: z.string().url(),
});
const MAX_BYTES = 50 * 1024 * 1024;

/** Only these are passed on as the type; anything else is a plain download. */
const safeType = (type: string | null) =>
  type && /^(application\/pdf|image\/(png|jpe?g|webp|gif))$/i.test(type)
    ? type.toLowerCase()
    : "application/octet-stream";

/**
 * POST /api/records/<id>/open {mode} (`portal.records.view` or `.download`,
 * `document.view`). Asks the ERP for a fresh signed link (the ERP audits it, and View marks
 * a patient's upload as seen), fetches the bytes here and streams them back, so the browser
 * never sees the storage URL. The document's header comes back in `X-Record` and the file
 * name in `X-File-Name` (both URL-encoded). Out of scope and unknown are the same 404.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id || id.length > 140) return apiFailure("not_found", 404);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("invalid_request", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      parsed.data.mode === "view"
        ? "portal.records.view"
        : "portal.records.download",
      { document: id },
    );
    const link = opened.parse(data);
    if (new URL(link.url).protocol !== "https:")
      return apiFailure("unavailable", 502);
    const file = await fetch(link.url, { cache: "no-store" });
    const length = Number(file.headers.get("content-length") ?? 0);
    if (!file.ok || !file.body || length > MAX_BYTES)
      return apiFailure("unavailable", 502);
    return finish(
      new Response(file.body, {
        status: 200,
        headers: {
          "Content-Type": safeType(file.headers.get("content-type")),
          "Content-Disposition": "attachment",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store",
          "X-Record": encodeURIComponent(
            JSON.stringify(mapRecord(link.document)),
          ),
          "X-File-Name": encodeURIComponent(link.file_name),
        },
      }) as never,
    );
  } catch (error) {
    if (error instanceof Response) return error;
    if (
      isV1Error(error) &&
      (error.code === "OUT_OF_SCOPE" || error.code === "NOT_FOUND")
    )
      return apiFailure("not_found", 404);
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
