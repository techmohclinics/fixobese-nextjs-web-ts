import type { ReactNode } from "react";
import PortalFrame from "@/components/shell/portal-frame";
import { requireAnySession } from "@/lib/auth/guard";

export const dynamic = "force-dynamic";

/** Screens every staff role shares, inside the same shell as their portal. */
export default async function Layout({ children }: { children: ReactNode }) {
  const { me, portal } = await requireAnySession("/settings/security");
  return (
    <PortalFrame
      user={{
        name: me.user.full_name,
        role: portal,
        clinics: me.clinics.map((c) => ({ name: c.name, city: "" })),
      }}
    >
      {children}
    </PortalFrame>
  );
}
