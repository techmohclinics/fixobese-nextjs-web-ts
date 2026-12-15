import type { ReactNode } from "react";
import type { Metadata } from "next";
import PortalFrame from "@/components/shell/portal-frame";
import { requireAnySession } from "@/lib/auth/guard";
import { portalShellUser } from "@/lib/portal-user";
import { PORTAL_ROLE_LABEL_KEY } from "@/lib/portal-role";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [{ portal }, labels] = await Promise.all([
    requireAnySession("/home"),
    getUiLabels(),
  ]);
  return { title: getUiLabelValue(labels, PORTAL_ROLE_LABEL_KEY[portal]) };
}

/**
 * The shell for every portal page. There is one set of URLs; who may open which page is
 * decided by the person's roles and capabilities (`RouteGate` on each page), and the menu
 * shows the items of every role they hold.
 */
export default async function Layout({ children }: { children: ReactNode }) {
  const { me, portals } = await requireAnySession("/home");
  return (
    <PortalFrame user={portalShellUser(me, portals)}>{children}</PortalFrame>
  );
}
