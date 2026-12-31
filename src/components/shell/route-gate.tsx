import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { requireRoute } from "@/lib/auth/route-access";
import { RouteForbidden } from "@/components/shell/route-states";
import type { Me } from "@/lib/auth/types";
import type { PortalRole } from "@/lib/portal-role";

type GateContext = { me: Me; portals: PortalRole[] };

/**
 * Wraps the content of every page in the portal. The URL has no role prefix, so this is
 * where a page is tied to the roles and capabilities that may open it (the route table is
 * in `src/nav`). `route` is the page's own URL pattern, for example `/patients/[id]`; a
 * test checks that each page names its own. Children may be a function to use the session.
 */
export default async function RouteGate({
  children,
  route,
}: {
  route: string;
  children: ReactNode | ((context: GateContext) => ReactNode);
}) {
  const access = await requireRoute(route);
  if (!access.exists) notFound();
  if (!access.allowed) return <RouteForbidden />;
  return typeof children === "function"
    ? children({ me: access.me, portals: access.portals })
    : children;
}
