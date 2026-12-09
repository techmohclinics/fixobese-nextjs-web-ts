import { z } from "zod";
import { apiSuccess, apiFailure } from "@/lib/api/response";
import { erpV1 } from "@/lib/erp";
import { verifySchema } from "@/lib/auth/types";
import { portalRolesOf } from "@/lib/auth/roles";
import {
  clearChallenge,
  readTokens,
  setTokens,
} from "@/lib/auth/session-cookies";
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
  if (!challenge || !(PORTAL_ROLES as readonly string[]).includes(portal))
    return apiFailure("unauthenticated", 401);

  try {
    const { data } = await erpV1<unknown>({
      method: "auth.staff_verify_otp",
      body: {
        challenge_id: challenge,
        code: parsed.data.code,
        keep_signed_in: keep === "1",
      },
    });
    const result = verifySchema.parse(data);
    const roles = portalRolesOf(result.me.roles.map((r) => r.id));
    if (!roles.includes(portal as PortalRole)) {
      // Right person, wrong portal: end the session just created and keep nothing.
      await erpV1({
        method: "auth.logout",
        body: {},
        accessToken: result.access_token,
      }).catch(() => undefined);
      const res = apiFailure("role_forbidden", 403);
      clearChallenge(res);
      return res;
    }
    const res = apiSuccess({
      role: portal,
      fullName: result.me.user.full_name,
    });
    setTokens(res, result, keep === "1");
    clearChallenge(res);
    return res;
  } catch (error) {
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
