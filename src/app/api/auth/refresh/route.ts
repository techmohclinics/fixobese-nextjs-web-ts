import { NextResponse } from "next/server";
import env from "@/env";
import { erpV1 } from "@/lib/erp";
import { isV1Error } from "@/lib/erp/v1-client";
import { tokensSchema } from "@/lib/auth/types";
import { PORTAL_HOME } from "@/lib/auth/roles";
import { safeReturnPath } from "@/lib/auth/guard";
import { clearTokens, readTokens, setTokens } from "@/lib/auth/session-cookies";

/**
 * Server components cannot write cookies, so a guarded page sends the browser
 * here: refresh once, then go back to the page. A failed refresh clears the
 * cookies and goes to sign-in once (no loop).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const base = env.NEXT_PUBLIC_APP_URL;
  const next =
    safeReturnPath(url.searchParams.get("next")) ?? PORTAL_HOME.dietitian;
  const { refresh, keep } = await readTokens();
  const toSignIn = (reason: string) => {
    const res = NextResponse.redirect(new URL(`/?reason=${reason}`, base));
    clearTokens(res);
    return res;
  };
  if (!refresh) return toSignIn("session");
  try {
    const { data } = await erpV1<unknown>({
      method: "auth.refresh",
      body: { refresh_token: refresh },
    });
    const res = NextResponse.redirect(new URL(next, base));
    setTokens(res, tokensSchema.parse(data), keep);
    return res;
  } catch (error) {
    // Sign out only on the codes auth.md names; 429, 5xx and others keep the tokens.
    if (
      isV1Error(error) &&
      ["SESSION_IDLE", "SESSION_EXPIRED", "REFRESH_INVALID"].includes(
        error.code,
      )
    )
      return toSignIn(error.code === "SESSION_IDLE" ? "timeout" : "session");
    // Network or server trouble: keep the tokens, show sign-in without the reason.
    return NextResponse.redirect(new URL("/", base));
  }
}
