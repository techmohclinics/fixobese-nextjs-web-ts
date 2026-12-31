import { z } from "zod";
import { apiFailure } from "@/lib/api/response";
import {
  REMOVE_REASONS,
  recordWrite,
  validDocument,
} from "@/lib/records-manage";

const body = z.object({
  reason: z.enum(REMOVE_REASONS),
  reasonText: z.string().max(1000).nullish(),
});

/**
 * POST /api/records/<id>/remove {reason, reasonText?} (`portal.records.remove`,
 * `document.manage`): removes a patient's upload with a reason; the patient is told by the
 * ERP. The free text goes only with "Other" (up to 300). Needs an Idempotency-Key.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!validDocument(id)) return apiFailure("not_found", 404);
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  const { reason, reasonText } = parsed.data;
  return recordWrite(
    "portal.records.remove",
    {
      document: id,
      reason,
      reason_text: reason === "Other" ? (reasonText ?? null) : null,
    },
    () => ({ done: true }),
    key,
  );
}
