import type { ReactNode } from "react";
import PortalFrame from "@/components/shell/portal-frame";
import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/guard";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return { title: getUiLabelValue(labels, "COMMON_ROLE_ENDOCRINOLOGIST") };
}

export default async function Layout({ children }: { children: ReactNode }) {
  const { me, portal } = await requireSession("endocrinologist");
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
