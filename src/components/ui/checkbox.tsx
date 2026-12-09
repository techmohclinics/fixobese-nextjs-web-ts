"use client";
import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";
type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: ReactNode;
  errorMessage?: string;
};
export default function Checkbox({
  className,
  errorMessage,
  id,
  label,
  ...props
}: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const checkbox = (
    <input
      aria-describedby={errorMessage ? errorId : undefined}
      aria-invalid={errorMessage ? true : undefined}
      className={cn(
        "size-4 shrink-0 rounded border-input accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50",
        className,
      )}
      id={inputId}
      type="checkbox"
      {...props}
    />
  );
  const control = label ? (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-foreground">
      {checkbox}
      {label}
    </label>
  ) : (
    checkbox
  );
  if (!errorMessage) return control;
  return (
    <div className="grid gap-1.5">
      {control}
      <p className="text-sm text-destructive" id={errorId} role="alert">
        {errorMessage}
      </p>
    </div>
  );
}
