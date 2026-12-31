"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { PlainUiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";

export type ConfirmResult = "confirmed" | "cancelled";
export type ConfirmOptions = {
  titleKey: PlainUiLabelKey;
  messageKey: PlainUiLabelKey;
  /** Defaults to COMMON_BUTTON_CONFIRM. */
  confirmKey?: PlainUiLabelKey;
  /** Defaults to COMMON_BUTTON_CANCEL. */
  cancelKey?: PlainUiLabelKey;
  /** Red confirm button for deletions. */
  destructive?: boolean;
};

type Confirm = (options: ConfirmOptions) => Promise<ConfirmResult>;
const ConfirmContext = createContext<Confirm | null>(null);

/** `const confirm = useConfirm(); if ((await confirm({...})) === "confirmed") ...` */
export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm)
    throw new Error("useConfirm must be used within ConfirmProvider.");
  return confirm;
}

/** Confirmation dialog (FND-004 AC-6): default focus is Cancel; Escape cancels. */
export default function ConfirmProvider({ children }: { children: ReactNode }) {
  const { getUiLabel } = useUiLabels();
  const [pending, setPending] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((result: ConfirmResult) => void) | null>(null);

  const confirm = useCallback<Confirm>((options) => {
    // A second request while one is open cancels the first.
    resolver.current?.("cancelled");
    setPending(options);
    return new Promise<ConfirmResult>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const settle = useCallback((result: ConfirmResult) => {
    resolver.current?.(result);
    resolver.current = null;
    setPending(null);
  }, []);

  const value = useMemo(() => confirm, [confirm]);

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <Dialog
        description={pending ? getUiLabel(pending.messageKey) : undefined}
        footer={
          pending ? (
            <>
              <LabelButton
                data-autofocus=""
                labelKey={pending.cancelKey ?? "COMMON_BUTTON_CANCEL"}
                onClick={() => settle("cancelled")}
                variant="outline"
              />
              <LabelButton
                labelKey={pending.confirmKey ?? "COMMON_BUTTON_CONFIRM"}
                onClick={() => settle("confirmed")}
                variant={pending.destructive ? "destructive" : "default"}
              />
            </>
          ) : null
        }
        onOpenChange={(open) => {
          if (!open) settle("cancelled");
        }}
        open={pending !== null}
        role="alertdialog"
        title={pending ? getUiLabel(pending.titleKey) : ""}
      >
        {null}
      </Dialog>
    </ConfirmContext.Provider>
  );
}
