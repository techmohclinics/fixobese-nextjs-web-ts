"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import LabelButton from "@/components/ui/label-button";
import PasswordField from "@/components/ui/password-field";
import useUiLabels from "@/hooks/use-ui-label";
import { focusFirstInvalid } from "@/lib/focus-invalid";
import { createNewPasswordSchema } from "@/lib/validation";

/** New password + confirm. The caller owns the request; `onSubmit` gets only the password. */
export default function NewPasswordForm({
  submitLabelKey,
  isLoading,
  error,
  onSubmit,
}: {
  submitLabelKey: "AUTH_RESET_BUTTON" | "AUTH_ACTIVATE_BUTTON";
  isLoading: boolean;
  error?: string;
  onSubmit: (password: string) => void;
}) {
  const { getUiLabel } = useUiLabels();
  const formRef = useRef<HTMLFormElement>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>(
    {},
  );

  useEffect(() => {
    if (errors.password || errors.confirm) focusFirstInvalid(formRef.current);
  }, [errors]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = createNewPasswordSchema(getUiLabel).safeParse({
      password,
      confirm,
    });
    if (!parsed.success) {
      const f = parsed.error.flatten().fieldErrors;
      setErrors({ password: f.password?.[0], confirm: f.confirm?.[0] });
      return;
    }
    setErrors({});
    onSubmit(password);
  }

  return (
    <form
      className="mt-8 grid gap-5"
      noValidate
      onSubmit={handleSubmit}
      ref={formRef}
    >
      <PasswordField
        autoComplete="new-password"
        errorMessage={errors.password}
        labelKey="AUTH_NEW_PASSWORD_LABEL"
        placeholderKey="AUTH_NEW_PASSWORD_PLACEHOLDER"
        onChange={(e) => setPassword(e.target.value)}
        required
        value={password}
      />
      <PasswordField
        autoComplete="new-password"
        errorMessage={errors.confirm}
        labelKey="AUTH_CONFIRM_PASSWORD_LABEL"
        placeholderKey="AUTH_CONFIRM_PASSWORD_PLACEHOLDER"
        onChange={(e) => setConfirm(e.target.value)}
        required
        value={confirm}
      />
      {error ? (
        <p
          className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      <LabelButton
        className="min-h-11 w-full"
        disabled={isLoading}
        isLoading={isLoading}
        labelKey={submitLabelKey}
        type="submit"
      />
    </form>
  );
}
