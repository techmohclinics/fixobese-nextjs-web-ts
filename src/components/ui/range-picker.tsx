import type { InputHTMLAttributes, ReactNode } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import { cn } from "@/lib/utils";

type RangePickerProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "defaultValue"
> & {
  label: ReactNode;
  value: number;
  valueLabel?: ReactNode;
};

export default function RangePicker({
  className,
  id,
  label,
  onChange,
  value,
  valueLabel,
  ...props
}: RangePickerProps) {
  const inputId = id ?? "range-picker";
  return (
    <Field>
      <div className="flex items-center justify-between gap-4">
        <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
        <output
          className="text-sm font-medium text-muted-foreground"
          htmlFor={inputId}
        >
          {valueLabel ?? value}
        </output>
      </div>
      <input
        className={cn(
          "h-2 w-full cursor-pointer accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        id={inputId}
        onChange={onChange}
        type="range"
        value={value}
        {...props}
      />
    </Field>
  );
}
