"use client";

import { useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import Button from "@/components/ui/button";
import useUiLabels from "@/hooks/use-ui-label";
import useModalBehavior from "@/hooks/use-modal-behavior";
import { cn } from "@/lib/utils";

export type ModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Overrides the default close-icon accessible name. */
  closeLabel?: string;
  children: ReactNode;
  /** Sticky footer (actions). */
  footer?: ReactNode;
  /** `dialog` is centred; `drawer` is a right-hand side panel. */
  variant?: "dialog" | "drawer";
  /** Drawer edge; default right. */
  placement?: "left" | "right";
  /** Click on the backdrop closes the modal. Off by default so forms are not lost. */
  dismissOnBackdrop?: boolean;
  /** `alertdialog` for confirmations. */
  role?: "dialog" | "alertdialog";
  className?: string;
  /** Portal theme (`data-portal-theme`) for a panel that must carry the shell colours outside the shell element. */
  theme?: string;
};

/**
 * Modal primitive behind `Dialog` and `Drawer`: portal, focus trap and restore,
 * Escape, inert background, scroll lock (see `useModalBehavior`).
 */
export default function Modal({
  children,
  className,
  closeLabel,
  description,
  dismissOnBackdrop = false,
  footer,
  onOpenChange,
  open,
  placement = "right",
  role = "dialog",
  theme,
  title,
  variant = "dialog",
}: ModalProps) {
  const { getUiLabel } = useUiLabels();
  const containerRef = useRef<HTMLDivElement>(null);
  const id = useId();
  useModalBehavior(open, containerRef, () => onOpenChange(false));

  if (!open || typeof document === "undefined") return null;
  const drawer = variant === "drawer";
  const close =
    closeLabel ??
    getUiLabel(
      drawer ? "COMMON_DRAWER_CLOSE_ARIA" : "COMMON_DIALOG_CLOSE_ARIA",
    );

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-50 flex bg-foreground/40 p-4",
        drawer
          ? cn("p-0", placement === "left" ? "justify-start" : "justify-end")
          : "items-center justify-center",
      )}
      data-modal-root=""
      data-portal-theme={theme}
      onMouseDown={(event) => {
        if (dismissOnBackdrop && event.target === event.currentTarget) {
          onOpenChange(false);
        }
      }}
    >
      <div
        aria-describedby={description ? `${id}-description` : undefined}
        aria-labelledby={`${id}-title`}
        aria-modal="true"
        className={cn(
          "flex max-h-full flex-col bg-card text-card-foreground shadow-xl outline-none",
          drawer
            ? cn(
                "h-full w-[min(100%,24rem)]",
                placement === "left" ? "border-r" : "border-l",
              )
            : "w-[min(100%,32rem)] rounded-xl border",
          className,
        )}
        ref={containerRef}
        role={role}
        tabIndex={-1}
      >
        <div className="flex items-center justify-between gap-4 border-b p-5">
          <div>
            <h2 className="text-lg font-semibold" id={`${id}-title`}>
              {title}
            </h2>
            {description ? (
              <p
                className="mt-1 text-sm text-muted-foreground"
                id={`${id}-description`}
              >
                {description}
              </p>
            ) : null}
          </div>
          <Button
            aria-label={close}
            className="size-11 text-inherit"
            onClick={() => onOpenChange(false)}
            size="icon"
            variant="ghost"
          >
            <X aria-hidden="true" className="size-4" />
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-3 border-t p-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
