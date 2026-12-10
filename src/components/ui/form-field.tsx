"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Props a control must spread to be wired to its label, hint and error. */
export type FormControlProps = {
  id: string;
  required?: boolean;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
};

type FormFieldProps = {
  /** Visible label (already resolved from a label key by the caller). */
  label: ReactNode;
  /** Renders the red `*` (hidden from assistive tech) and `required` on the control. */
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  id?: string;
  className?: string;
  /** Render the control with the generated accessibility props spread on it. */
  children: (control: FormControlProps) => ReactNode;
};

/**
 * Shared label + control + hint + inline error wiring (FND-004 AC-1, AC-2).
 * The error sits directly under the control, is linked with `aria-describedby`
 * and the control gets `aria-invalid="true"`.
 */
export default function FormField({
  children,
  className,
  error,
  hint,
  id,
  label,
  required,
}: FormFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const describedBy =
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className={cn("grid content-start gap-2", className)}>
      <label className="text-sm font-medium text-foreground" htmlFor={fieldId}>
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-0.5 text-destructive">
            *
          </span>
        ) : null}
      </label>
      {children({
        id: fieldId,
        required: required || undefined,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy,
      })}
      {hint ? (
        <p className="text-sm text-muted-foreground" id={hintId}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="text-sm text-destructive" id={errorId} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
