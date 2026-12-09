"use client";

import type { ReactNode } from "react";
import type { PortalRoleLabelKey } from "@/lib/portal-role";
import type { UiLabels } from "@/types";
import AppProvider from "@/providers/app-provider";

type ProvidersProps = {
  children: ReactNode;
  uiLabels: UiLabels;
  portalRoleLabelKey: PortalRoleLabelKey;
};

export default function Providers({
  children,
  uiLabels,
  portalRoleLabelKey,
}: ProvidersProps) {
  return (
    <AppProvider portalRoleLabelKey={portalRoleLabelKey} uiLabels={uiLabels}>
      {children}
    </AppProvider>
  );
}
