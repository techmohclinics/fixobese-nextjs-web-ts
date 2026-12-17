import "server-only";

import type { NextResponse } from "next/server";
import { apiFailure } from "@/lib/api/response";
import { erpV1 } from "@/lib/erp";
import { isV1Error } from "@/lib/erp/v1-client";
import { tokensSchema, type Tokens } from "@/lib/auth/types";
import { clearTokens, readTokens, setTokens } from "@/lib/auth/session-cookies";
import { auditDenied } from "@/lib/audit/denied";

const SESSION_ENDED = [
  "SESSION_IDLE",
  "SESSION_EXPIRED",
  "REFRESH_INVALID",
  "UNAUTHENTICATED",
];

/**
 * A signed-in ERP call from a route handler. A missing or rejected access token
 * is refreshed once and the call repeated once (auth.md "When a signed-in call
 * returns 401"). `finish` puts any new tokens on the response, or clears the
 * cookies when the session has ended.
 */
export async function staffCall<T>(
  method: string,
  body: unknown,
  options: {
    http?: "GET" | "POST";
    query?: Record<string, string | number | undefined>;
    idempotencyKey?: string;
  } = {},
) {
  const { access, refresh, keep } = await readTokens();
  let fresh: Tokens | undefined;
  const run = (token: string) =>
    erpV1<T>({
      method,
      body,
      http: options.http,
      query: options.query,
      idempotencyKey: options.idempotencyKey,
      accessToken: token,
    });
  const refreshTokens = async () => {
    if (!refresh) throw apiFailure("unauthenticated", 401);
    const r = await erpV1<unknown>({
      method: "auth.refresh",
      body: { refresh_token: refresh },
    });
    fresh = tokensSchema.parse(r.data);
    return fresh.access_token;
  };
  try {
    let result;
    try {
      result = await run(access ?? (await refreshTokens()));
    } catch (error) {
      if (!isV1Error(error) || error.code !== "UNAUTHENTICATED" || fresh)
        throw error;
      result = await run(await refreshTokens());
    }
    return { data: result.data, finish: finishWith(fresh, keep) };
  } catch (error) {
    if (isV1Error(error) && SESSION_ENDED.includes(error.code)) {
      const res = apiFailure(error.code.toLowerCase(), 401);
      // Another tab may have just rotated the refresh token and set new cookies. The browser
      // retries once with whatever it holds now (`apiRequest`); only a second refusal clears them.
      if (error.code !== "REFRESH_INVALID") clearTokens(res);
      throw res;
    }
    // A refusal (no capability, patient out of scope) is audited here, once, for every route.
    await auditDenied(error, method, body, options.query);
    throw error;
  }
}

const finishWith =
  (fresh: Tokens | undefined, keep: boolean) => (res: NextResponse) => {
    if (fresh) setTokens(res, fresh, keep);
    return res;
  };
