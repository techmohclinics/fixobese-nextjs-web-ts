import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import Input from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";

type DatePickerProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: ReactNode;
};

export default function DatePicker({ id, label, ...props }: DatePickerProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <Field>
      <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
      <Input id={inputId} type="date" {...props} />
    </Field>
  );
}
