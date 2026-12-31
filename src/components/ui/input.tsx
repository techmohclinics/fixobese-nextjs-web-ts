import type { InputHTMLAttributes, Ref } from "react";
import { cn } from "@/lib/utils";
export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  ref?: Ref<HTMLInputElement>;
};
export default function Input({ className, type, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "flex h-10 w-full rounded-lg border border-input bg-card px-4 py-3 text-sm leading-5 text-foreground transition-shadow outline-none file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:text-disabled-foreground aria-invalid:border-danger-border aria-invalid:ring-2 aria-invalid:ring-destructive/15",
        className,
      )}
      type={type}
      {...props}
    />
  );
}
