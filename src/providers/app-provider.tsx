"use client";

import { createContext, useContext, useMemo } from "react";
import type { UiLabels } from "@/types";

type AppProviderProps = {
  children: React.ReactNode;
  uiLabels: UiLabels;
};

type AppContextValue = Pick<AppProviderProps, "uiLabels">;

const AppProviderContext = createContext<AppContextValue | null>(null);

export default function AppProvider({
  children,
  uiLabels,
}: AppProviderProps) {
  const value = useMemo(() => ({ uiLabels }), [uiLabels]);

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
