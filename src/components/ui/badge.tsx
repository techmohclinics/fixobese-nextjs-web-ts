import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant =
  | "default"
  | "secondary"
  | "outline"
  | "success"
  | "warning"
  | "destructive"
  | "info"
  | "neutral";
type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: BadgeVariant;
  /** Figma "Style": Soft (tinted fill) or Outline (white with a coloured border). */
  appearance?: "soft" | "outline";
};

/* Figma "Web status badge": 24 px pill, 14 px regular text, five types x two styles. */
const soft: Record<BadgeVariant, string> = {
  default: "border-transparent bg-primary text-primary-foreground",
  secondary: "border-transparent bg-secondary text-secondary-foreground",
  outline: "border-border bg-card text-foreground",
  success: "border-transparent bg-success-soft text-success",
  warning: "border-transparent bg-warning-soft text-warning",
  destructive: "border-transparent bg-danger-soft text-destructive",
  info: "border-transparent bg-info-soft text-info",
  neutral: "border-transparent bg-secondary text-foreground",
};
const outlined: Partial<Record<BadgeVariant, string>> = {
  success: "border-success-border bg-card text-success",
  warning: "border-warning-border bg-card text-warning",
  destructive: "border-danger-border bg-card text-destructive",
  info: "border-info-border bg-card text-info",
  neutral: "border-border bg-card text-foreground",
};

export default function Badge({
  appearance = "soft",
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full border px-2 text-sm leading-5 font-normal whitespace-nowrap",
        appearance === "outline" && outlined[variant]
          ? outlined[variant]
          : soft[variant],
        className,
      )}
      {...props}
    />
  );
}
