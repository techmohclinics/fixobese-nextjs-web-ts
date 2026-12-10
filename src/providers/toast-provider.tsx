"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import useUiLabels from "@/hooks/use-ui-label";
import { cn } from "@/lib/utils";

export type ToastTone = "info" | "success" | "error";
export type ToastInput = { message: string; tone?: ToastTone };
type ToastItem = Required<ToastInput> & { id: number };

export const TOAST_AUTO_DISMISS_MS = 5000;
export const TOAST_MAX_VISIBLE = 3;

type ToastApi = {
  toast: (input: ToastInput) => number;
  dismiss: (id: number) => void;
};
const ToastContext = createContext<ToastApi | null>(null);

export function useToast() {
  const api = useContext(ToastContext);
  if (!api) throw new Error("useToast must be used within ToastProvider.");
  return api;
}

const toneClass: Record<ToastTone, string> = {
  info: "border-border bg-card text-foreground",
  success: "border-success/30 bg-card text-success",
  error: "border-destructive/30 bg-card text-destructive",
};

function ToastView({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: () => void;
}) {
  const { getUiLabel } = useUiLabels();
  useEffect(() => {
    if (item.tone === "error") return; // errors stay until dismissed
    const timer = setTimeout(onDismiss, TOAST_AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [item.tone, onDismiss]);

  return (
    <div
      className={cn(
        "pointer-events-auto flex min-h-12 items-center gap-3 rounded-lg border py-2 pr-2 pl-4 text-sm leading-5 shadow-lg motion-reduce:transition-none",
        toneClass[item.tone],
      )}
      role={item.tone === "error" ? "alert" : "status"}
    >
      <p className="flex-1">{item.message}</p>
      <button
        aria-label={getUiLabel("COMMON_TOAST_DISMISS_ARIA")}
        className="inline-flex size-8 items-center justify-center rounded-md hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        onClick={onDismiss}
        type="button"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}

/**
 * Toast region (FND-004 AC-14): `aria-live="polite"`, errors use `role="alert"`
 * and persist, others auto-dismiss at 5 s, at most 3 are visible.
 */
export default function ToastProvider({ children }: { children: ReactNode }) {
  const { getUiLabel } = useUiLabels();
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((input: ToastInput) => {
    const id = nextId.current++;
    setItems((current) =>
      [
        ...current,
        { id, message: input.message, tone: input.tone ?? "info" },
      ].slice(-TOAST_MAX_VISIBLE),
    );
    return id;
  }, []);

  const api = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-label={getUiLabel("COMMON_TOAST_REGION_ARIA")}
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 z-[60] grid w-[min(100%-2rem,22rem)] gap-2"
        role="region"
      >
        {items.map((item) => (
          <ToastView
            item={item}
            key={item.id}
            onDismiss={() => dismiss(item.id)}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
