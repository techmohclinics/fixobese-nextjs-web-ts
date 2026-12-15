"use client";

import type { TextareaHTMLAttributes } from "react";
import type { PlainUiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";
import FormField from "@/components/ui/form-field";
import Textarea from "@/components/ui/textarea";

type TextareaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  labelKey: PlainUiLabelKey;
  /** Required: every input tells the user what to type (FND-004). */
  placeholderKey: PlainUiLabelKey;
  errorMessage?: string;
};

/** Textarea with label, required asterisk and inline error. */
export default function TextareaField({
  errorMessage,
  id,
  labelKey,
  placeholderKey,
  required,
  ...props
}: TextareaFieldProps) {
  const { getUiLabel } = useUiLabels();
  return (
    <FormField
      error={errorMessage}
      id={id}
      label={getUiLabel(labelKey)}
      required={required}
    >
      {(control) => (
        <Textarea
          {...control}
          placeholder={getUiLabel(placeholderKey)}
          {...props}
        />
      )}
    </FormField>
  );
}
