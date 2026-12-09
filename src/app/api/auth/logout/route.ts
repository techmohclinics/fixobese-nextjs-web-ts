import { apiSuccess } from "@/lib/api/response";
import { erpV1 } from "@/lib/erp";
import {
  clearChallenge,
  clearTokens,
  readTokens,
} from "@/lib/auth/session-cookies";

/** Ends this session on the server, then always clears the cookies, even if the call failed. */
export async function POST() {
  const { access } = await readTokens();
  if (access)
    await erpV1({ method: "auth.logout", body: {}, accessToken: access }).catch(
      () => undefined,
    );
  const res = apiSuccess({ signedOut: true });
  clearTokens(res);
  clearChallenge(res);
  return res;
}
