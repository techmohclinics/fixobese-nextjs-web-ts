import { z } from "zod";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { isV1Error } from "@/lib/erp/v1-client";
import {
  mapReferralCards,
  mapSavedReferral,
  saveInput,
  toSaveBody,
} from "@/lib/referrals";

const query = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  // W14 (guide v5): the patient's ID or name contains it; only active patients.
  search: z.string().trim().max(140).default(""),
  activeOnly: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
});

/** GET /api/referrals (`portal.referrals.cards`, `referral.create`): one card per patient the user reaches, by name. */
export async function GET(request: Request) {
  const parsed = query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.referrals.cards",
      undefined,
      {
        http: "GET",
        query: {
          page: parsed.data.page,
          page_size: parsed.data.pageSize,
          search: parsed.data.search || undefined,
          active_only: parsed.data.activeOnly ? "true" : undefined,
        },
      },
    );
    const res = apiSuccess(mapReferralCards(data));
    res.headers.set("Cache-Control", "no-store");
    return finish(res);
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}

/**
 * POST /api/referrals {patient, referTo} (`portal.referrals.save`): replaces the patient's
 * referrals; none removes them all. Last save wins (the ERP has no version token) and a
 * repeat of the same save changes nothing, so no Idempotency-Key is needed. A patient outside
 * the user's care is 404.
 */
export async function POST(request: Request) {
  const parsed = saveInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("invalid_request", 400);
  try {
    const { data, finish } = await staffCall<unknown>(
      "portal.referrals.save",
      toSaveBody(parsed.data),
    );
    return finish(apiSuccess(mapSavedReferral(data)));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    if (isV1Error(error) && error.code === "OUT_OF_SCOPE")
      return apiFailure("not_found", 404);
    if (isV1Error(error) && error.code === "VALIDATION_ERROR")
      return apiFailure("validation_error", 422);
    return failFromError(error);
  }
}
