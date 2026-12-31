import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
type LoaderProps = HTMLAttributes<HTMLDivElement> & {
  label?: ReactNode;
  size?: "sm" | "md" | "lg";
};
const sizes = {
  sm: "size-4 border-2",
  md: "size-6 border-2",
  lg: "size-9 border-[3px]",
};
export default function Loader({
  className,
  label,
  size = "md",
  ...props
}: LoaderProps) {
  return (
    <div
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-2 text-sm text-muted-foreground",
        className,
      )}
      role="status"
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "animate-spin rounded-full border-primary/25 border-t-primary motion-reduce:animate-none motion-reduce:opacity-60",
          sizes[size],
        )}
      />
      {label ? <span>{label}</span> : null}
    </div>
  );
}
