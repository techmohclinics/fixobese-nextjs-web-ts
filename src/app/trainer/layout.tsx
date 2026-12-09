import type { ReactNode } from "react";
import PortalFrame from "@/components/shell/portal-frame";
import { requireSession } from "@/lib/auth/guard";

export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: ReactNode }) {
  const { me, portal } = await requireSession("personal_trainer");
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
