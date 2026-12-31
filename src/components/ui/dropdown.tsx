"use client";

import { ChevronDown, Check } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { cn } from "@/lib/utils";

export type DropdownOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type DropdownProps = {
  options: DropdownOption[];
  /** Selected value (single) or values (multiple). */
  value: string | string[];
  onChange: (value: string | string[]) => void;
  multiple?: boolean;
  placeholder?: string;
  id?: string;
  disabled?: boolean;
  required?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  "aria-label"?: string;
  className?: string;
};

/**
 * Figma "web drop down" + "web menu": 40 px trigger (12 px corners), menu card
 * with a grey-6 border, 16 px corners, 8 px padding and 40 px items; multiple
 * mode shows a checkbox in each item. Select-only combobox pattern: Arrow keys,
 * Home/End, Enter/Space select, Escape closes, focus stays on the trigger.
 */
export default function Dropdown({
  options,
  value,
  onChange,
  multiple = false,
  placeholder,
  id,
  disabled,
  className,
  ...aria
}: DropdownProps) {
  const { getUiLabel } = useUiLabels();
  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const listId = `${triggerId}-list`;
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const selected = Array.isArray(value) ? value : value ? [value] : [];
  const labels = options
    .filter((o) => selected.includes(o.value))
    .map((o) => o.label);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  function choose(option: DropdownOption) {
    if (option.disabled) return;
    if (multiple) {
      onChange(
        selected.includes(option.value)
          ? selected.filter((v) => v !== option.value)
          : [...selected, option.value],
      );
    } else {
      onChange(option.value);
      setOpen(false);
    }
  }

  function move(delta: number) {
    setActive((i) => {
      let next = i;
      for (let n = 0; n < options.length; n += 1) {
        next = (next + delta + options.length) % options.length;
        if (!options[next].disabled) return next;
      }
      return i;
    });
  }

  function handleKey(event: KeyboardEvent<HTMLButtonElement>) {
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp":
        event.preventDefault();
        if (!open) {
          setOpen(true);
          setActive(
            Math.max(
              0,
              options.findIndex((o) => selected.includes(o.value)),
            ),
          );
        } else move(event.key === "ArrowDown" ? 1 : -1);
        break;
      case "Home":
        if (open) {
          event.preventDefault();
          setActive(0);
        }
        break;
      case "End":
        if (open) {
          event.preventDefault();
          setActive(options.length - 1);
        }
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (open) choose(options[active]);
        else setOpen(true);
        break;
      case "Escape":
        if (open) {
          event.preventDefault();
          setOpen(false);
        }
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  }

  return (
    <div className={cn("relative w-full", className)} ref={root}>
      <button
        aria-activedescendant={open ? `${triggerId}-opt-${active}` : undefined}
        aria-controls={open ? listId : undefined}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={cn(
          "flex h-10 w-full items-center gap-2 rounded-lg border border-input bg-card px-4 py-2 text-left text-sm leading-5 text-foreground outline-none focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:text-disabled-foreground aria-[invalid=true]:border-danger-border",
          open && "border-foreground",
        )}
        disabled={disabled}
        id={triggerId}
        onClick={() => {
          setOpen((o) => !o);
          setActive(
            Math.max(
              0,
              options.findIndex((o) => selected.includes(o.value)),
            ),
          );
        }}
        onKeyDown={handleKey}
        role="combobox"
        type="button"
        {...aria}
      >
        <span
          className={cn(
            "min-w-0 flex-1 truncate",
            labels.length === 0 && "text-muted-foreground",
          )}
        >
          {labels.length
            ? labels.join(", ")
            : (placeholder ?? getUiLabel("COMMON_DROPDOWN_PLACEHOLDER"))}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <ul
          aria-multiselectable={multiple || undefined}
          className="absolute z-30 mt-2 grid max-h-72 w-full gap-2 overflow-auto rounded-2xl border border-[#737373] bg-card p-2 shadow-md"
          id={listId}
          onMouseDown={(e) => e.preventDefault()}
          role="listbox"
        >
          {options.map((option, index) => {
            const isSelected = selected.includes(option.value);
            return (
              <li
                aria-disabled={option.disabled || undefined}
                aria-selected={isSelected}
                className={cn(
                  "flex h-10 cursor-pointer items-center gap-2 rounded-xl border-[0.5px] border-transparent px-4 py-2 text-sm leading-5 text-foreground",
                  index === active && "bg-secondary",
                  isSelected && "border-foreground",
                  option.disabled &&
                    "cursor-not-allowed text-disabled-foreground",
                )}
                id={`${triggerId}-opt-${index}`}
                key={option.value}
                onClick={() => choose(option)}
                onMouseEnter={() => !option.disabled && setActive(index)}
                role="option"
              >
                {multiple ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-foreground bg-card",
                      isSelected &&
                        "border-primary bg-primary text-primary-foreground",
                    )}
                  >
                    {isSelected ? (
                      <Check className="size-3" strokeWidth={3} />
                    ) : null}
                  </span>
                ) : null}
                <span className="flex-1 truncate">{option.label}</span>
                {!multiple && isSelected ? (
                  <Check aria-hidden="true" className="size-4 text-primary" />
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
