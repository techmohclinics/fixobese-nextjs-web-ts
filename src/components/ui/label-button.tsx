"use client";

import type { ButtonHTMLAttributes } from "react";
import type { PlainUiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";
import Button from "@/components/ui/button";
import type { ButtonSize, ButtonVariant } from "@/components/ui/button";

type LabelButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "size"
> & {
  labelKey: PlainUiLabelKey;
  size?: ButtonSize;
  variant?: ButtonVariant;
  isLoading?: boolean;
};

export default function LabelButton({
  className,
  isLoading,
  labelKey,
  size,
  type = "button",
  variant,
  ...props
}: LabelButtonProps) {
  const { getUiLabel } = useUiLabels();

  return (
    <Button
      className={className}
      isLoading={isLoading}
      size={size}
      type={type}
      variant={variant}
      {...props}
    >
      {getUiLabel(labelKey)}
    </Button>
  );
}
