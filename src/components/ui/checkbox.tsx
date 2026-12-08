"use client";
import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: ReactNode;
};
export default function Checkbox({
  className,
  id,
  label,
  ...props
}: CheckboxProps) {
  const checkbox = (
    <input
      className={cn(
        "size-4 shrink-0 rounded border-input accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50",
        className,
      )}
      id={id}
      type="checkbox"
      {...props}
    />
  );
  if (!label) return checkbox;
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-foreground">
      {checkbox}
      {label}
    </label>
  );
}
