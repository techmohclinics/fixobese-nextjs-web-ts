import type { ReactNode } from "react";
import PortalFrame from "@/components/shell/portal-frame";
import { requireAnySession } from "@/lib/auth/guard";
import { portalShellUser } from "@/lib/portal-user";

export const dynamic = "force-dynamic";

/** Screens every staff role shares, inside the same shell as their portal. */
export default async function Layout({ children }: { children: ReactNode }) {
  const { me, portals } = await requireAnySession("/settings/security");
  return (
    <PortalFrame user={portalShellUser(me, portals)}>{children}</PortalFrame>
  );
}
