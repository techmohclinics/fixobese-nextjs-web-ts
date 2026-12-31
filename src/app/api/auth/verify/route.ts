import { z } from "zod";
import { apiSuccess, apiFailure } from "@/lib/api/response";
import { erpV1 } from "@/lib/erp";
import { completeSignIn } from "@/lib/auth/complete-sign-in";
import { readTokens } from "@/lib/auth/session-cookies";
import { failFromError } from "@/lib/auth/route-helpers";
import { PORTAL_ROLES, type PortalRole } from "@/lib/portal-role";

const requestSchema = z.object({ code: z.string().regex(/^\d{6}$/) });

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  const { challenge, portal: stored } = await readTokens();
  const [portal, keep] = (stored ?? "").split(":");
  const known =
    portal === "auto" || (PORTAL_ROLES as readonly string[]).includes(portal);
  if (!challenge || !known) return apiFailure("unauthenticated", 401);

  try {
    const { data } = await erpV1<unknown>({
      method: "auth.staff_verify_otp",
      body: {
        challenge_id: challenge,
        code: parsed.data.code,
        keep_signed_in: keep === "1",
      },
    });
    return await completeSignIn(
      data,
      portal === "auto" ? undefined : (portal as PortalRole),
      keep === "1",
    );
  } catch (error) {
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
