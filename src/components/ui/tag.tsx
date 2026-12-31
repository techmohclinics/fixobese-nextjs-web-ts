"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type TagProps = {
  children: ReactNode;
  removeLabel: string;
  onRemove?: () => void;
  className?: string;
};

export default function Tag({
  children,
  className,
  onRemove,
  removeLabel,
}: TagProps) {
  return (
    <span
      className={cn(
        "inline-flex min-h-8 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-sm text-foreground",
        className,
      )}
    >
      {children}
      {onRemove ? (
        <button
          aria-label={removeLabel}
          className="ml-1 rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          onClick={onRemove}
          type="button"
        >
          <X aria-hidden="true" className="size-3.5" />
        </button>
      ) : null}
    </span>
  );
}
