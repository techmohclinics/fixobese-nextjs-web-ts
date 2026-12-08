import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
type AlertProps = HTMLAttributes<HTMLDivElement> & {
  variant?: "default" | "destructive" | "success" | "warning";
};
const styles = {
  default: "border-border bg-card text-foreground",
  destructive: "border-destructive/20 bg-destructive/5 text-destructive",
  success: "border-success/20 bg-success/5 text-success",
  warning: "border-warning/20 bg-warning/5 text-warning",
} satisfies Record<NonNullable<AlertProps["variant"]>, string>;
export default function Alert({
  className,
  role,
  variant = "default",
  ...props
}: AlertProps) {
  return (
    <div
      className={cn(
        "relative w-full rounded-lg border p-4 text-sm [&>svg~*]:pl-7",
        styles[variant],
        className,
      )}
      role={role ?? (variant === "destructive" ? "alert" : "status")}
      {...props}
    />
  );
}
