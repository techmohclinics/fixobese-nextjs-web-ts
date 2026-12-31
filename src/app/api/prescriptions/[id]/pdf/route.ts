import { z } from "zod";
import { apiFailure } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import { pdfLinkSchema } from "@/lib/patient/erp-prescriptions";

/**
 * GET /api/prescriptions/<id>/pdf: asks the ERP for a fresh signed link
 * (`portal.prescriptions.pdf`, which audits the opening) and streams the bytes
 * from this origin, so the viewer never sees a storage URL (SHR-008 AC-10).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.prescriptions.pdf",
      undefined,
      { http: "GET", query: { prescription: id } },
    );
    const link = pdfLinkSchema.parse(data);
    const file = await fetch(link.url, { cache: "no-store" });
    if (!file.ok || !file.body) return apiFailure("unavailable", 502);
    return finish(
      new Response(file.body, {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": "inline",
          "Cache-Control": "private, no-store",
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
