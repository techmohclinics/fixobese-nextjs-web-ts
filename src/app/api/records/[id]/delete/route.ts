import { apiFailure } from "@/lib/api/response";
import { recordWrite, validDocument } from "@/lib/records-manage";

/**
 * POST /api/records/<id>/delete (`portal.records.delete`, `document.manage`): deletes a
 * clinic document for good. Needs an Idempotency-Key (a retry then returns the first answer).
 * A patient's upload or a prescription's PDF is refused by the ERP (422 on `document`).
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!validDocument(id)) return apiFailure("not_found", 404);
  const key = request.headers.get("Idempotency-Key");
  if (!key) return apiFailure("idempotency_key_required", 400);
  return recordWrite(
    "portal.records.delete",
    { document: id },
    () => ({ done: true }),
    key,
  );
}
