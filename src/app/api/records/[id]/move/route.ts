import { z } from "zod";
import { apiFailure } from "@/lib/api/response";
import { recordWrite, validDocument } from "@/lib/records-manage";
import { RECORD_CATEGORIES } from "@/lib/records";

const body = z.object({
  category: z.enum(RECORD_CATEGORIES),
  documentType: z.string().max(140).nullish(),
});

/**
 * POST /api/records/<id>/move {category, documentType?} (`portal.records.move`,
 * `document.manage`): the document goes to the other category; without a type the ERP picks
 * the category's first active one. No idempotency key: a repeat is refused as "already in
 * this category", so the dialog reloads.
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
    "portal.records.move",
    {
      document: id,
      category: parsed.data.category,
      document_type: parsed.data.documentType ?? null,
    },
    (data) => {
      const d = z
        .object({ category: z.string(), document_type: z.string().nullable() })
        .parse(data);
      return { category: d.category, documentType: d.document_type };
    },
  );
}
