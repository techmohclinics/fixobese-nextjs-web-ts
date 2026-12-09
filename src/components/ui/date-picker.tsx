"use client";

import type { InputHTMLAttributes, ReactNode } from "react";
import FormField from "@/components/ui/form-field";
import Input from "@/components/ui/input";

type DatePickerProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: ReactNode;
  errorMessage?: string;
  /** ISO `YYYY-MM-DD` bounds; the native grid blocks keyboard and pointer entry outside them. */
  min?: string;
  max?: string;
};

/**
 * Native date input (keyboard grid and calendar come from the browser) with
 * min/max constraints, required asterisk and inline error.
 */
export default function DatePicker({
  errorMessage,
  id,
  label,
  required,
  ...props
}: DatePickerProps) {
  return (
    <FormField error={errorMessage} id={id} label={label} required={required}>
      {(control) => <Input {...control} type="date" {...props} />}
    </FormField>
  );
}
