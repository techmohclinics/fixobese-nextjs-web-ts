import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;
export default function Select({ className, children, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        "flex h-10 w-full appearance-none rounded-lg border border-input bg-card px-4 py-2 text-sm leading-5 text-foreground outline-none focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:text-disabled-foreground aria-invalid:border-danger-border",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
