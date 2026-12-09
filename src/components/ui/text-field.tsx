"use client";

import { type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import type { PlainUiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";
import { cn } from "@/lib/utils";
import FormField from "@/components/ui/form-field";
import Input from "@/components/ui/input";

export type TextFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "placeholder"
> & {
  labelKey: PlainUiLabelKey;
  placeholderKey?: PlainUiLabelKey;
  errorKey?: PlainUiLabelKey;
  errorMessage?: string;
  /** Rendered inside the input's right edge (for example the password toggle). */
  endAdornment?: ReactNode;
  ref?: Ref<HTMLInputElement>;
};

export default function TextField({
  className,
  endAdornment,
  errorKey,
  errorMessage,
  id,
  labelKey,
  placeholderKey,
  ref,
  required,
  ...props
}: TextFieldProps) {
  const { getUiLabel } = useUiLabels();
  const errorText =
    errorMessage ?? (errorKey ? getUiLabel(errorKey) : undefined);

  return (
    <FormField
      error={errorText}
      id={id}
      label={getUiLabel(labelKey)}
      required={required}
    >
      {(control) => (
        <div className="relative">
          <Input
            {...control}
            className={cn(
              "min-h-11 rounded-lg",
              endAdornment && "pr-14",
              className,
            )}
            placeholder={
              placeholderKey ? getUiLabel(placeholderKey) : undefined
            }
            ref={ref}
            {...props}
          />
          {endAdornment ? (
            <div className="absolute inset-y-0 right-1 flex items-center">
              {endAdornment}
            </div>
          ) : null}
        </div>
      )}
    </FormField>
  );
}
