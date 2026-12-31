import type { ReactNode } from "react";
import Alert from "@/components/ui/alert";

type InlineFeedbackProps = {
  tone: "info" | "success" | "error";
  children: ReactNode;
  className?: string;
};

/** In-page copy of a toast message: `role="alert"` for errors, `role="status"` otherwise. */
export default function InlineFeedback({
  children,
  className,
  tone,
}: InlineFeedbackProps) {
  const variant =
    tone === "error"
      ? "destructive"
      : tone === "success"
        ? "success"
        : "default";
  return (
    <Alert className={className} variant={variant}>
      {children}
    </Alert>
  );
}
