"use client";

import { CalendarDays } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Calendar from "@/components/ui/calendar";
import FormField from "@/components/ui/form-field";
import useUiLabels from "@/hooks/use-ui-label";
import { cn } from "@/lib/utils";
import { parseIso } from "@/lib/calendar";

type DateFieldProps = {
  label: ReactNode;
  /** ISO `YYYY-MM-DD` (empty string = none). */
  value: string;
  onChange: (iso: string) => void;
  min?: string;
  max?: string;
  required?: boolean;
  errorMessage?: string;
  id?: string;
  disabled?: boolean;
};

/** Figma date field: 40 px trigger showing the date, calendar card opens below. */
export default function DateField({
  label,
  value,
  onChange,
  min,
  max,
  required,
  errorMessage,
  id,
  disabled,
}: DateFieldProps) {
  const { getUiLabel } = useUiLabels();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const parsed = parseIso(value);
  const shown = parsed
    ? new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(new Date(parsed.y, parsed.m, parsed.d))
    : "";

  return (
    <FormField error={errorMessage} id={id} label={label} required={required}>
      {(control) => (
        <div className="relative" ref={root}>
          <button
            {...control}
            aria-expanded={open}
            aria-haspopup="dialog"
            className={cn(
              "flex h-10 w-full items-center gap-2 rounded-lg border border-input bg-card px-4 py-3 text-left text-sm leading-5 text-foreground outline-none focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:text-disabled-foreground aria-invalid:border-danger-border",
              open && "border-foreground",
            )}
            disabled={disabled}
            onClick={() => setOpen((o) => !o)}
            ref={trigger}
            type="button"
          >
            <span className={cn("flex-1", !shown && "text-muted-foreground")}>
              {shown || getUiLabel("COMMON_CALENDAR_CHOOSE_DATE")}
            </span>
            <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
          </button>
          {open ? (
            <div className="absolute z-30 mt-2">
              <Calendar
                max={max}
                min={min}
                onSelect={(iso) => {
                  onChange(iso);
                  setOpen(false);
                  trigger.current?.focus();
                }}
                value={value}
              />
            </div>
          ) : null}
        </div>
      )}
    </FormField>
  );
}
