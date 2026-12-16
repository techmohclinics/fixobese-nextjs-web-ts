import { z } from "zod";
import { apiFailure } from "@/lib/api/response";
import { recordWrite, validDocument } from "@/lib/records-manage";

const body = z.object({ name: z.string().max(200) });

/**
 * POST /api/records/<id>/rename {name} (`portal.records.rename`, `document.manage`): every
 * document can be renamed. The ERP tidies the spaces and checks 1 to 60 characters; the
 * answer carries the name as saved. The same name writes nothing, so a retry is safe.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!validDocument(id)) return apiFailure("not_found", 404);
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  return recordWrite(
    "portal.records.rename",
    { document: id, name: parsed.data.name },
    (data) => ({ name: z.object({ name: z.string() }).parse(data).name }),
  );
}
