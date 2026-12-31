import { z } from "zod";
import { apiSuccess, apiFailure } from "@/lib/api/response";
import { erpV1 } from "@/lib/erp";
import { isV1Error } from "@/lib/erp/v1-client";
import { meSchema, tokensSchema } from "@/lib/auth/types";
import { portalRolesOf } from "@/lib/auth/roles";
import { clearTokens, readTokens, setTokens } from "@/lib/auth/session-cookies";
import { failFromError } from "@/lib/auth/route-helpers";

/** Current user. Refreshes once when the access token is gone or rejected. */
export async function GET() {
  const { access, refresh, keep } = await readTokens();
  if (!access && !refresh) return apiFailure("unauthenticated", 401);

  const readMe = (token: string) =>
    erpV1<unknown>({
      method: "portal.me.get",
      http: "GET",
      accessToken: token,
    });

  try {
    let fresh: z.infer<typeof tokensSchema> | undefined;
    let data: unknown;
    try {
      if (!access)
        throw Object.assign(new Error("no access"), { refreshNeeded: true });
      data = (await readMe(access)).data;
    } catch (error) {
      const needsRefresh =
        (isV1Error(error) && error.code === "UNAUTHENTICATED") ||
        (error as { refreshNeeded?: boolean }).refreshNeeded;
      if (!needsRefresh || !refresh) throw error;
      const r = await erpV1<unknown>({
        method: "auth.refresh",
        body: { refresh_token: refresh },
      });
      fresh = tokensSchema.parse(r.data);
      data = (await readMe(fresh.access_token)).data;
    }
    const me = meSchema.parse(data);
    const res = apiSuccess({
      me,
      portals: portalRolesOf(me.roles.map((r) => r.id)),
    });
    if (fresh) setTokens(res, fresh, keep);
    return res;
  } catch (error) {
    if (
      isV1Error(error) &&
      [
        "SESSION_IDLE",
        "SESSION_EXPIRED",
        "REFRESH_INVALID",
        "UNAUTHENTICATED",
      ].includes(error.code)
    ) {
      const res = apiFailure(error.code.toLowerCase(), 401);
      clearTokens(res);
      return res;
    }
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
