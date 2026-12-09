"use client";

import type { ReactNode, SelectHTMLAttributes } from "react";
import type { PlainUiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";
import FormField from "@/components/ui/form-field";
import Select from "@/components/ui/select";

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  labelKey: PlainUiLabelKey;
  placeholderKey?: PlainUiLabelKey;
  errorMessage?: string;
  children: ReactNode;
};

/** Select with label, required asterisk, placeholder option and inline error. */
export default function SelectField({
  children,
  errorMessage,
  id,
  labelKey,
  placeholderKey = "COMMON_SELECT_PLACEHOLDER",
  required,
  ...props
}: SelectFieldProps) {
  const { getUiLabel } = useUiLabels();
  return (
    <FormField
      error={errorMessage}
      id={id}
      label={getUiLabel(labelKey)}
      required={required}
    >
      {(control) => (
        <Select {...control} {...props}>
          <option value="">{getUiLabel(placeholderKey)}</option>
          {children}
        </Select>
      )}
    </FormField>
  );
}
