"use client";

import { useId, type InputHTMLAttributes } from "react";
import type { PlainUiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";
import { cn } from "@/lib/utils";
import Input from "@/components/ui/input";

type TextFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "placeholder"
> & {
  labelKey: PlainUiLabelKey;
  placeholderKey?: PlainUiLabelKey;
  errorKey?: PlainUiLabelKey;
  errorMessage?: string;
};

export default function TextField({
  className,
  errorKey,
  errorMessage,
  id,
  labelKey,
  placeholderKey,
  ...props
}: TextFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const errorId = `${fieldId}-error`;
  const { getUiLabel } = useUiLabels();
  const errorText =
    errorMessage ?? (errorKey ? getUiLabel(errorKey) : undefined);

  return (
    <div className="grid gap-1.5">
      <label className="text-sm font-medium text-foreground" htmlFor={fieldId}>
        {getUiLabel(labelKey)}
      </label>
      <Input
        aria-describedby={errorText ? errorId : undefined}
        aria-invalid={Boolean(errorText)}
        className={cn("min-h-11 rounded-lg", className)}
        id={fieldId}
        placeholder={placeholderKey ? getUiLabel(placeholderKey) : undefined}
        {...props}
      />
      {errorText ? (
        <p className="text-sm text-destructive" id={errorId}>
          {errorText}
        </p>
      ) : null}
    </div>
  );
}
