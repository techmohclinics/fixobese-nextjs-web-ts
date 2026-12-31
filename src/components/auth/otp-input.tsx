"use client";

import {
  useEffect,
  useRef,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { fillBoxes, otpDigits } from "@/lib/auth/otp";

type Props = {
  boxes: string[];
  onChange: (boxes: string[]) => void;
  invalid?: boolean;
  describedBy?: string;
  disabled?: boolean;
  /** Increase to move focus to the first box (after a failed code). */
  focusSignal?: number;
};

/** Six single-digit boxes (FND-008 AC-2, AC-3): auto-advance, Backspace back, arrows, paste. */
export default function OtpInput({
  boxes,
  onChange,
  invalid,
  describedBy,
  disabled,
  focusSignal,
}: Props) {
  const { getUiLabel } = useUiLabels();
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const focusBox = (i: number) => refs.current[i]?.focus();
  useEffect(() => {
    if (focusSignal) refs.current[0]?.focus();
  }, [focusSignal]);

  const set = (i: number, digit: string) =>
    onChange(boxes.map((b, j) => (j === i ? digit : b)));

  function handleChange(i: number, raw: string) {
    const digits = otpDigits(raw);
    if (!digits) return;
    if (digits.length > 1) {
      const r = fillBoxes(boxes, i, digits);
      onChange(r.boxes);
      focusBox(r.focus);
      return;
    }
    set(i, digits);
    if (i < 5) focusBox(i + 1);
  }

  function handleKey(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      if (boxes[i]) set(i, "");
      else if (i > 0) {
        e.preventDefault();
        set(i - 1, "");
        focusBox(i - 1);
      }
    } else if (e.key === "ArrowLeft" && i > 0) focusBox(i - 1);
    else if (e.key === "ArrowRight" && i < 5) focusBox(i + 1);
  }

  function handlePaste(i: number, e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const r = fillBoxes(boxes, i, e.clipboardData.getData("text"));
    onChange(r.boxes);
    focusBox(r.focus);
  }

  return (
    <div
      aria-label={getUiLabel("AUTH_OTP_GROUP_ARIA")}
      className="grid w-full min-w-0 grid-cols-6 gap-2"
      role="group"
    >
      {boxes.map((digit, i) => (
        <input
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          aria-label={getUiLabel("AUTH_OTP_DIGIT_ARIA", { index: i + 1 })}
          autoComplete={i === 0 ? "one-time-code" : "off"}
          className="h-12 w-full min-w-0 rounded-lg border border-input bg-card text-center text-base leading-6 text-foreground focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/20 focus-visible:outline-none disabled:text-disabled-foreground aria-[invalid=true]:border-danger-border"
          disabled={disabled}
          inputMode="numeric"
          key={i}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKey(i, e)}
          onPaste={(e) => handlePaste(i, e)}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="text"
          value={digit}
        />
      ))}
    </div>
  );
}
