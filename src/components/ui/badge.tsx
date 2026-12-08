import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?:
    "default" | "secondary" | "outline" | "success" | "warning" | "destructive";
};
const styles = {
  default: "border-transparent bg-primary text-primary-foreground",
  secondary: "border-transparent bg-secondary text-secondary-foreground",
  outline: "border-border text-foreground",
  success: "border-transparent bg-success/10 text-success",
  warning: "border-transparent bg-warning/10 text-warning",
  destructive: "border-transparent bg-destructive/10 text-destructive",
} satisfies Record<NonNullable<BadgeProps["variant"]>, string>;
export default function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs leading-5 font-semibold",
        styles[variant],
        className,
      )}
      {...props}
    />
  );
}
