import { apiFailure } from "@/lib/api/response";
import { initInput, initUpload } from "@/lib/records-upload";

/** POST /api/records/upload/init (`files.init_upload`, `document.upload`): step 1 of a clinic upload. */
export async function POST(request: Request) {
  const parsed = initInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  return initUpload(parsed.data);
}
