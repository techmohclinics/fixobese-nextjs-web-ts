import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ChipProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: "default" | "soft" | "outline" | "success" | "warning";
};
const variants = {
  default: "border-transparent bg-primary text-primary-foreground",
  soft: "border-transparent bg-accent text-accent-foreground",
  outline: "border-border bg-card text-foreground",
  success: "border-success/20 bg-success/10 text-success",
  warning: "border-warning/20 bg-warning/10 text-warning",
} satisfies Record<NonNullable<ChipProps["variant"]>, string>;

export default function Chip({
  className,
  variant = "soft",
  ...props
}: ChipProps) {
  return (
    <span
      className={cn(
        "inline-flex min-h-7 items-center rounded-full border px-3 py-1 text-xs font-medium",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
