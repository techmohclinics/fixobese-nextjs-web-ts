"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import useUiLabels from "@/hooks/use-ui-label";
import TextField, { type TextFieldProps } from "@/components/ui/text-field";

type PasswordFieldProps = Omit<TextFieldProps, "type" | "endAdornment">;

/**
 * Password input with a show/hide toggle (FND-004 AC-3). The toggle is a real
 * button (Enter/Space), exposes `aria-pressed`, swaps its accessible name and
 * has a 44 px touch target. The value is never read or logged here.
 */
export default function PasswordField(props: PasswordFieldProps) {
  const { getUiLabel } = useUiLabels();
  const [visible, setVisible] = useState(false);
  const name = getUiLabel(
    visible ? "COMMON_PASSWORD_HIDE" : "COMMON_PASSWORD_SHOW",
  );
  const Icon = visible ? EyeOff : Eye;

  return (
    <TextField
      autoComplete="current-password"
      {...props}
      endAdornment={
        <button
          aria-label={name}
          aria-pressed={visible}
          className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          onClick={() => setVisible((current) => !current)}
          type="button"
        >
          <Icon aria-hidden="true" className="size-4" />
        </button>
      }
      type={visible ? "text" : "password"}
    />
  );
}
