"use client";

import type { ReactNode } from "react";
import type { UiLabels } from "@/types";
import AppProvider from "@/providers/app-provider";

type ProvidersProps = {
  children: ReactNode;
  uiLabels: UiLabels;
};

export default function Providers({ children, uiLabels }: ProvidersProps) {
  return (
    <AppProvider uiLabels={uiLabels}>{children}</AppProvider>
  );
}
