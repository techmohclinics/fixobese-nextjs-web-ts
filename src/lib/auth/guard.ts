import "server-only";

import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { PORTAL_HOME } from "@/lib/auth/roles";
import type { PortalRole } from "@/lib/portal-role";

/** Same-origin, in-portal return paths only (FND-012 AC-1). */
export function safeReturnPath(path: string | null | undefined) {
  if (
    !path ||
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.includes("\\")
  )
    return null;
  // Pages are not prefixed by role, so any in-app page may be returned to; the public
  // sign-in pages and the API are not return targets.
  const first = path.split(/[/?#]/)[1] ?? "";
  const notPages = [
    "",
    "api",
    "verify",
    "forgot-password",
    "reset-password",
    "activate",
  ];
  return notPages.includes(first) ? null : path;
}

/**
 * Guard for a portal's server components. Not signed in: sign-in (or a refresh
 * that returns here). Signed in for another portal: that portal's home. The
 * check reads the ERP session on every request; nothing about the user comes
 * from client input (AC-9).
 */
export async function requireSession(portal: PortalRole, returnPath?: string) {
  const session = await getSession();
  if (session.status === "refresh") {
    redirect(
      `/api/auth/refresh?next=${encodeURIComponent(safeReturnPath(returnPath) ?? PORTAL_HOME[portal])}`,
    );
  }
  if (session.status === "none") redirect("/");
  if (!session.portals.includes(portal)) {
    const own = session.portals[0];
    redirect(own ? PORTAL_HOME[own] : "/?reason=session");
  }
  return { me: session.me, portal };
}

/** Guard for screens every portal shares (settings): any portal the person may use. */
export async function requireAnySession(returnPath: string) {
  const session = await getSession();
  if (session.status === "refresh")
    redirect(`/api/auth/refresh?next=${encodeURIComponent(returnPath)}`);
  if (session.status === "none") redirect("/");
  const portal = session.portals[0];
  if (!portal) redirect("/?reason=session");
  return { me: session.me, portal, portals: session.portals };
}

/** For the sign-in page: signed-in users go to their own home (FND-007 AC-14). */
export async function redirectIfSignedIn() {
  const session = await getSession();
  if (session.status === "ok" && session.portals[0])
    redirect(PORTAL_HOME[session.portals[0]]);
}
