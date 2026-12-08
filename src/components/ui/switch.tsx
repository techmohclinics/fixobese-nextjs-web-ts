"use client";
import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
type SwitchProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: ReactNode;
};
export default function Switch({
  checked,
  className,
  defaultChecked,
  disabled,
  id,
  label,
  onChange,
  ...props
}: SwitchProps) {
  return (
    <label
      className={cn("inline-flex items-center gap-3", disabled && "opacity-50")}
    >
      <span className="relative inline-flex h-6 w-11 shrink-0">
        <input
          checked={checked}
          className={cn(
            "peer absolute inset-0 z-10 m-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed",
            className,
          )}
          defaultChecked={defaultChecked}
          disabled={disabled}
          id={id}
          onChange={onChange}
          role="switch"
          type="checkbox"
          {...props}
        />
        <span className="absolute inset-0 rounded-full bg-input transition-colors peer-checked:bg-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring" />
        <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
      {label ? <span className="text-sm text-foreground">{label}</span> : null}
    </label>
  );
}
