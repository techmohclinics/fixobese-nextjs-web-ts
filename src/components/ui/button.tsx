import type { ButtonHTMLAttributes } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
export type ButtonSize = "default" | "sm" | "lg" | "xl" | "icon";
type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "size"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
};

/*
 * Figma "Web buttons": pill, three types (filled / outline / ghost), hover goes
 * to the darker shade, disabled to the light tint (no opacity), loading shows
 * only a spinner at the same width.
 */
const variants: Record<ButtonVariant, string> = {
  default:
    "bg-primary text-primary-foreground hover:bg-primary-hover disabled:bg-primary-disabled",
  secondary:
    "bg-secondary text-secondary-foreground hover:bg-border disabled:text-disabled-foreground",
  outline:
    "border border-primary bg-transparent text-primary hover:border-primary-hover hover:text-primary-hover disabled:border-primary-disabled disabled:text-primary-disabled",
  ghost:
    "bg-transparent text-primary hover:text-primary-hover disabled:text-primary-disabled",
  destructive:
    "bg-destructive text-destructive-foreground hover:bg-destructive/90 disabled:bg-destructive/40",
  link: "rounded-md bg-transparent text-primary underline-offset-4 hover:underline disabled:text-primary-disabled",
};
const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-4 text-xs leading-[18px]",
  default: "h-10 px-4 text-sm leading-5",
  lg: "h-12 px-6 text-base leading-6",
  xl: "h-14 px-6 text-base leading-6",
  icon: "size-10 p-0",
};

export default function Button({
  children,
  className,
  disabled,
  isLoading = false,
  size = "default",
  variant = "default",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "relative inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none disabled:pointer-events-none",
        variants[variant],
        sizes[size],
        variant === "link" && "h-auto px-0",
        className,
      )}
      aria-busy={isLoading || undefined}
      disabled={disabled || isLoading}
      type={type}
      {...props}
    >
      {isLoading ? (
        <>
          <LoaderCircle
            aria-hidden="true"
            className="absolute size-5 animate-spin"
          />
          {/* Keep the width and the accessible name; only the spinner is seen. */}
          <span className="invisible inline-flex items-center gap-2">
            {children}
          </span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
