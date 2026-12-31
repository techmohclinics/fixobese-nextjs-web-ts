"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SegmentedOption<T extends string | number> = {
  value: T;
  label: ReactNode;
  /** Accessible name when the visible label is not enough (for example a number). */
  ariaLabel?: string;
};

type SegmentedControlProps<T extends string | number> = {
  options: SegmentedOption<T>[];
  /** Accessible name of the group. */
  ariaLabel: string;
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  className?: string;
};

/**
 * Radio-group segmented control (FND-004 AC-4): one selected option, roving
 * tabindex, arrow keys move and select, Home/End jump.
 */
export default function SegmentedControl<T extends string | number>({
  ariaLabel,
  className,
  defaultValue,
  onChange,
  options,
  value,
}: SegmentedControlProps<T>) {
  const [internal, setInternal] = useState<T | undefined>(
    defaultValue ?? options[0]?.value,
  );
  const selected = value ?? internal;
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function select(index: number) {
    const next = options[index];
    if (!next) return;
    if (value === undefined) setInternal(next.value);
    onChange?.(next.value);
    refs.current[index]?.focus();
  }

  function onKeyDown(event: KeyboardEvent, index: number) {
    const last = options.length - 1;
    const target =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? index === last
          ? 0
          : index + 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? index === 0
            ? last
            : index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : undefined;
    if (target === undefined) return;
    event.preventDefault();
    select(target);
  }

  return (
    <div
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center gap-1 rounded-lg bg-muted p-1",
        className,
      )}
      role="radiogroup"
    >
      {options.map((option, index) => {
        const checked = option.value === selected;
        return (
          <button
            aria-checked={checked}
            aria-label={option.ariaLabel}
            className={cn(
              "min-h-9 min-w-11 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              checked && "bg-card text-foreground shadow-sm",
            )}
            key={String(option.value)}
            onClick={() => select(index)}
            onKeyDown={(event) => onKeyDown(event, index)}
            ref={(element) => {
              refs.current[index] = element;
            }}
            role="radio"
            tabIndex={checked ? 0 : -1}
            type="button"
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
