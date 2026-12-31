import "server-only";

import { apiFailure } from "@/lib/api/response";
import { getSession, can } from "@/lib/auth/session";
import type { PortalRole } from "@/lib/portal-role";

/**
 * Guard for route handlers: 401 without a session, 403 for the wrong portal or a
 * missing capability. Role, clinic and user id are taken from the session only.
 * Returns the session or a ready failure response.
 */
export async function guardApi(options: {
  portal: PortalRole;
  capability?: string;
}) {
  const session = await getSession();
  if (session.status !== "ok")
    return { response: apiFailure("unauthenticated", 401) } as const;
  if (!session.portals.includes(options.portal))
    return { response: apiFailure("forbidden", 403) } as const;
  if (options.capability && !can(session.me, options.capability))
    return { response: apiFailure("forbidden", 403) } as const;
  return { me: session.me } as const;
}

/**
 * Out-of-scope patients look exactly like missing ones (FND-012 AC-3): the ERP's
 * `OUT_OF_SCOPE` and `NOT_FOUND` both become the same 404 body.
 */
export const notFoundResponse = () => apiFailure("not_found", 404);
export const isScopeDenied = (code: string) =>
  code === "OUT_OF_SCOPE" || code === "NOT_FOUND";
