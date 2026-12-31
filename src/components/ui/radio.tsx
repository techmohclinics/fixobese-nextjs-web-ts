"use client";
import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type RadioProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: ReactNode;
};

/** Figma "radio btn" (green): 20 px ring, filled primary dot when selected. */
export default function Radio({ className, id, label, ...props }: RadioProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const input = (
    <input
      className={cn(
        "size-5 shrink-0 cursor-pointer appearance-none rounded-full border border-foreground bg-card checked:border-primary checked:bg-[radial-gradient(circle,var(--primary)_0_40%,transparent_45%)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:border-input disabled:checked:bg-[radial-gradient(circle,var(--primary-disabled)_0_40%,transparent_45%)]",
        className,
      )}
      id={inputId}
      type="radio"
      {...props}
    />
  );
  if (!label) return input;
  return (
    <label
      className="inline-flex cursor-pointer items-center gap-2 text-sm leading-5 text-muted-foreground"
      htmlFor={inputId}
    >
      {input}
      {label}
    </label>
  );
}
