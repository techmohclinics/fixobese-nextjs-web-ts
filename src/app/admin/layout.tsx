import type { ReactNode } from "react";
import PortalFrame from "@/components/shell/portal-frame";
import { requireSession } from "@/lib/auth/guard";

export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: ReactNode }) {
  const { me, portal } = await requireSession("admin");
  return (
    <PortalFrame
      user={{
        name: me.user.full_name,
        role: portal,
        capabilities: me.capabilities,
        clinics: me.clinics.map((c) => ({ name: c.name, city: "" })),
        // Super-admin (all clinics) gets the full list in the frame; Admin keeps the linked ones.
        clinicScope: {
          kind: me.scope?.all_patients ? "all" : "mine",
          clinics: me.clinics.map((c) => ({
            id: c.id,
            name: c.name,
            isLive: c.is_live !== false,
          })),
        },
      }}
    >
      {children}
    </PortalFrame>
  );
}
