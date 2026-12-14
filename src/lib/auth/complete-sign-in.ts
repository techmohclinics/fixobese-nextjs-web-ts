import "server-only";

import { apiFailure, apiSuccess } from "@/lib/api/response";
import { erpV1 } from "@/lib/erp";
import { verifySchema } from "@/lib/auth/types";
import { portalRolesOf } from "@/lib/auth/roles";
import { clearChallenge, setTokens } from "@/lib/auth/session-cookies";
import type { PortalRole } from "@/lib/portal-role";

/**
 * The shared end of every sign-in that returns tokens (`staff_verify_otp`, and
 * `staff_login` / `invite_activate` when `code_required` is false). Checks the
 * person may use this portal; if not, ends the session just created and keeps nothing.
 */
export async function completeSignIn(
  data: unknown,
  requested: PortalRole | undefined,
  keep: boolean,
) {
  const result = verifySchema.parse(data);
  const roles = portalRolesOf(result.me.roles.map((r) => r.id));
  // No portal asked for (one shared sign-in page): open the person's first portal.
  const portal = requested ?? roles[0];
  if (!portal || !roles.includes(portal)) {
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
    status: "signed_in",
    role: portal,
    fullName: result.me.user.full_name,
  });
  setTokens(res, result, keep);
  clearChallenge(res);
  return res;
}
