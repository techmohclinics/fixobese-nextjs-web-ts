import type { TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;
export default function Textarea({ className, ...props }: TextareaProps) {
  return (
    <textarea
      className={cn(
        "flex min-h-24 w-full resize-y rounded-lg border border-input bg-card px-4 py-3 text-sm leading-5 text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:text-disabled-foreground aria-invalid:border-danger-border",
        className,
      )}
      {...props}
    />
  );
}
