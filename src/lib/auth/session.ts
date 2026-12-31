import "server-only";

import { cache } from "react";
import { erpV1 } from "@/lib/erp";
import { isV1Error } from "@/lib/erp/v1-client";
import { meSchema, type Me } from "@/lib/auth/types";
import { portalRolesOf } from "@/lib/auth/roles";
import { readTokens } from "@/lib/auth/session-cookies";
import type { PortalRole } from "@/lib/portal-role";

export type SessionState =
  | { status: "ok"; me: Me; portals: PortalRole[] }
  /** The access token is gone or was rejected but a refresh token exists. */
  | { status: "refresh" }
  | { status: "none" };

/**
 * The current staff session for a server component. Scope is never cached across
 * requests: `portal.me.get` runs once per request (React `cache`), so a role,
 * clinic or deactivation change shows on the next request (FND-012 AC-7).
 * Server components cannot set cookies, so a stale access token returns
 * `refresh` and the caller redirects through `/api/auth/refresh`.
 */
export const getSession = cache(async (): Promise<SessionState> => {
  const { access, refresh } = await readTokens();
  if (!access) return refresh ? { status: "refresh" } : { status: "none" };
  try {
    const { data } = await erpV1<unknown>({
      method: "portal.me.get",
      http: "GET",
      accessToken: access,
    });
    const parsed = meSchema.safeParse(data);
    if (!parsed.success) return { status: "none" };
    return {
      status: "ok",
      me: parsed.data,
      portals: portalRolesOf(parsed.data.roles.map((r) => r.id)),
    };
  } catch (error) {
    if (isV1Error(error) && error.code === "UNAUTHENTICATED")
      return refresh ? { status: "refresh" } : { status: "none" };
    // Backend down: fail closed (no content) rather than guess.
    return { status: "none" };
  }
});

/** The `can` check for a capability from `me.capabilities` (never from role names). */
export const can = (me: Me, capability: string) =>
  me.capabilities.includes(capability);
