import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;
export default function Select({ className, children, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        "flex min-h-10 w-full appearance-none rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
