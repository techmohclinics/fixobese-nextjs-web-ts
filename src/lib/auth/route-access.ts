import "server-only";

import { getAllNavigation } from "@/nav";
import { requireSession } from "@/lib/auth/guard";
import { routeAccess } from "@/lib/portal-nav";
import type { PortalRole } from "@/lib/portal-role";

/**
 * Route gate for a portal page (ADM-005 AC-3): the signed-in user, and whether the
 * menu item that owns this path is one they hold a capability for. Call it first in
 * every page that sits behind a capability and show `RouteForbidden` when `allowed`
 * is false, before any data request. The capability list comes from the ERP session,
 * never from the browser.
 */
export async function requireRoute(portal: PortalRole, pathname: string) {
  const { me } = await requireSession(portal, pathname);
  const access = routeAccess(
    getAllNavigation(portal),
    pathname,
    me.capabilities,
  );
  return { me, ...access };
}
