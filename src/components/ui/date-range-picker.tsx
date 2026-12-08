import type { ReactNode } from "react";
import DatePicker from "@/components/ui/date-picker";
import { cn } from "@/lib/utils";

type DateRangePickerProps = {
  startLabel: ReactNode;
  endLabel: ReactNode;
  startValue?: string;
  endValue?: string;
  onStartChange?: (value: string) => void;
  onEndChange?: (value: string) => void;
  className?: string;
  disabled?: boolean;
};

export default function DateRangePicker({
  className,
  disabled,
  endLabel,
  endValue,
  onEndChange,
  onStartChange,
  startLabel,
  startValue,
}: DateRangePickerProps) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2", className)}>
      <DatePicker
        disabled={disabled}
        label={startLabel}
        max={endValue || undefined}
        onChange={(event) => onStartChange?.(event.target.value)}
        value={startValue}
      />
      <DatePicker
        disabled={disabled}
        label={endLabel}
        min={startValue || undefined}
        onChange={(event) => onEndChange?.(event.target.value)}
        value={endValue}
      />
    </div>
  );
}
