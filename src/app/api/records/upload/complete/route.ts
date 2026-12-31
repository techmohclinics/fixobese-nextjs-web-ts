import { apiFailure } from "@/lib/api/response";
import { completeInput, completeUpload } from "@/lib/records-upload";

/**
 * POST /api/records/upload/complete {ticket} (`files.complete`, `document.upload`): step 3. It
 * is idempotent in the ERP, so a repeat with the same ticket after a 503 is safe.
 */
export async function POST(request: Request) {
  const parsed = completeInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  return completeUpload(parsed.data);
}
