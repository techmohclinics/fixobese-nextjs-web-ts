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
        "checked:bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22white%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22><path d=%22M3 8.5l3 3 7-7%22/></svg>')] fx-checkbox size-5 shrink-0 cursor-pointer appearance-none rounded-[4px] border border-foreground bg-card bg-center bg-no-repeat checked:border-primary checked:bg-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:border-input disabled:checked:bg-primary-disabled",
        className,
      )}
      id={inputId}
      type="checkbox"
      {...props}
    />
  );
  const control = label ? (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm leading-5 text-muted-foreground">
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
