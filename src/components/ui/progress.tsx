import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ProgressProps = HTMLAttributes<HTMLDivElement> & {
  value: number;
  label: string;
};

export default function Progress({
  className,
  label,
  value,
  ...props
}: ProgressProps) {
  const safeValue = Math.min(100, Math.max(0, value));
  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={safeValue}
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-secondary",
        className,
      )}
      role="progressbar"
      {...props}
    >
      <div
        className="h-full bg-primary transition-[width]"
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
}
