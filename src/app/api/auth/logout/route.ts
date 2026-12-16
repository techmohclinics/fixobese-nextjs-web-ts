import { apiSuccess } from "@/lib/api/response";
import { staffCall } from "@/lib/auth/staff-call";
import { clearChallenge, clearTokens } from "@/lib/auth/session-cookies";

/**
 * Ends this session on the server, then always clears the cookies, even if the call failed.
 * An expired access token is refreshed once and the call repeated (`staffCall`), so the ERP
 * session is really closed and not left open until it times out.
 */
export async function POST() {
  await staffCall("auth.logout", {}).catch(() => undefined);
  const res = apiSuccess({ signedOut: true });
  clearTokens(res);
  clearChallenge(res);
  return res;
}
