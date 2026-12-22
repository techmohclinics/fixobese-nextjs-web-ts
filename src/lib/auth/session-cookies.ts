import "server-only";

import type { NextResponse } from "next/server";
import { cookies } from "next/headers";
import env from "@/env";
import { authCookieOptions } from "@/lib/security/cookies";
import type { Tokens } from "@/lib/auth/types";

/**
 * Tokens live only in httpOnly cookies (never in JS-readable storage). The ERP
 * docs suggest localStorage for SPAs; a server-rendered portal keeps them here.
 * Keep-signed-in only decides whether the cookies outlive the browser.
 */
export const COOKIE = {
  access: "fixobese_access",
  refresh: "fixobese_refresh",
  keep: "fixobese_keep",
  challenge: "fixobese_auth_challenge",
  challengeMask: "fixobese_auth_mask",
  challengePortal: "fixobese_auth_portal",
  twoStepChallenge: "fixobese_2step_challenge",
} as const;

export const CHALLENGE_MAX_AGE = 600;

export function setChallenge(
  res: NextResponse,
  challenge: {
    challenge_id: string;
    masked_mobile: string;
    expires_in: number;
    resend_in: number;
  },
  portal: string,
) {
  const opts = authCookieOptions(
    env.NEXT_PUBLIC_ENV,
    challenge.expires_in || CHALLENGE_MAX_AGE,
  );
  res.cookies.set(COOKIE.challenge, challenge.challenge_id, opts);
  res.cookies.set(
    COOKIE.challengeMask,
    `${challenge.masked_mobile}|${challenge.resend_in}|${Date.now()}`,
    opts,
  );
  res.cookies.set(COOKIE.challengePortal, portal, opts);
}

export function clearChallenge(res: NextResponse) {
  for (const name of [
    COOKIE.challenge,
    COOKIE.challengeMask,
    COOKIE.challengePortal,
  ])
    res.cookies.delete(name);
}

/** Session cookies expire with the token; unticked keep-signed-in uses session cookies. */
export function setTokens(res: NextResponse, tokens: Tokens, keep: boolean) {
  const access = authCookieOptions(
    env.NEXT_PUBLIC_ENV,
    tokens.access_expires_in,
  );
  const refresh = authCookieOptions(
    env.NEXT_PUBLIC_ENV,
    keep ? tokens.refresh_expires_in : undefined,
  );
  res.cookies.set(COOKIE.access, tokens.access_token, access);
  res.cookies.set(COOKIE.refresh, tokens.refresh_token, refresh);
  res.cookies.set(COOKIE.keep, keep ? "1" : "0", refresh);
}

export function clearTokens(res: NextResponse) {
  for (const name of [COOKIE.access, COOKIE.refresh, COOKIE.keep])
    res.cookies.delete(name);
}

export async function readTokens() {
  const jar = await cookies();
  return {
    access: jar.get(COOKIE.access)?.value,
    refresh: jar.get(COOKIE.refresh)?.value,
    keep: jar.get(COOKIE.keep)?.value === "1",
    challenge: jar.get(COOKIE.challenge)?.value,
    portal: jar.get(COOKIE.challengePortal)?.value,
  };
}
