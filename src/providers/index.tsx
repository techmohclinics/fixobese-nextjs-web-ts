"use client";

import type { ReactNode } from "react";
import type { UiLabels } from "@/types";
import AppProvider from "@/providers/app-provider";
import ConfirmProvider from "@/providers/confirm-provider";
import ToastProvider from "@/providers/toast-provider";

type ProvidersProps = {
  children: ReactNode;
  uiLabels: UiLabels;
};

export default function Providers({ children, uiLabels }: ProvidersProps) {
  return (
    <AppProvider uiLabels={uiLabels}>
      <ToastProvider>
        <ConfirmProvider>{children}</ConfirmProvider>
      </ToastProvider>
    </AppProvider>
  );
}
