"use client";

import { createContext, useContext, useMemo } from "react";
import type { PortalRoleLabelKey } from "@/lib/portal-role";
import type { UiLabels } from "@/types";

type AppProviderProps = {
  children: React.ReactNode;
  uiLabels: UiLabels;
  portalRoleLabelKey: PortalRoleLabelKey;
};

type AppContextValue = Pick<
  AppProviderProps,
  "uiLabels" | "portalRoleLabelKey"
>;

const AppProviderContext = createContext<AppContextValue | null>(null);

export default function AppProvider({
  children,
  uiLabels,
  portalRoleLabelKey,
}: AppProviderProps) {
  const value = useMemo(
    () => ({ uiLabels, portalRoleLabelKey }),
    [uiLabels, portalRoleLabelKey],
  );

  return (
    <AppProviderContext.Provider value={value}>
      {children}
    </AppProviderContext.Provider>
  );
}

export function useApp() {
  const app = useContext(AppProviderContext);
  if (!app) throw new Error("useApp must be used within AppProvider.");
  return app;
}
