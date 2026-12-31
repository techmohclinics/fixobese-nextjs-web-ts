import "server-only";

import { requireAnySession } from "@/lib/auth/guard";
import { routeAccessFor } from "@/nav";

/**
 * Route gate for a portal page (ADM-005 AC-3): the signed-in user and whether one of
 * their roles, with its capabilities, owns this URL. There is no role prefix in the URL,
 * so every page asks here first and shows `RouteForbidden` when `allowed` is false,
 * before any data request. Roles and capabilities come from the ERP session, never from
 * the browser. `exists: false` means no menu owns the URL (not found).
 */
export async function requireRoute(pathname: string) {
  const { me, portals } = await requireAnySession("/home");
  return { me, portals, ...routeAccessFor(pathname, portals, me.capabilities) };
}
