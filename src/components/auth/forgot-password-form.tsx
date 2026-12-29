"use client";

import Link from "@/components/ui/app-link";
import { useRef, useState, type FormEvent } from "react";
import LabelButton from "@/components/ui/label-button";
import TextField from "@/components/ui/text-field";
import useUiLabels from "@/hooks/use-ui-label";
import useApiRequest from "@/hooks/use-api-request";
import { ApiClientError } from "@/lib/api/client";
import { focusFirstInvalid } from "@/lib/focus-invalid";
import { createSignInSchema } from "@/lib/validation";

export default function ForgotPasswordForm() {
  const { getUiLabel } = useUiLabels();
  const { execute, isLoading } = useApiRequest();
  const formRef = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const value = email.trim().toLowerCase();
    // Reuse the email rule from sign-in; the password half is not used here.
    const parsed = createSignInSchema(getUiLabel).shape.email.safeParse(value);
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message);
      queueMicrotask(() => focusFirstInvalid(formRef.current));
      return;
    }
    setFieldError(undefined);
    try {
      await execute("/api/auth/forgot-password", {
        method: "POST",
        body: { email: value },
      });
      setSentTo(value);
    } catch (e) {
      // The same confirmation for every address; only rate limits and outages differ.
      setError(
        e instanceof ApiClientError && e.code === "rate_limited"
          ? getUiLabel("ERR_RATE_LIMITED")
          : getUiLabel("ERR_UNKNOWN"),
      );
    }
  }

  if (sentTo) {
    return (
      <div className="mt-8 grid gap-5">
        <p
          className="rounded-lg bg-success/10 p-3 text-sm text-success"
          role="status"
        >
          {getUiLabel("AUTH_FORGOT_CONFIRMATION", { email: sentTo })}
        </p>
        <Link
          className="text-sm font-medium text-primary hover:underline"
          href="/"
        >
          {getUiLabel("AUTH_BACK_TO_SIGN_IN")}
        </Link>
      </div>
    );
  }

  return (
    <form
      className="mt-8 grid gap-5"
      noValidate
      onSubmit={handleSubmit}
      ref={formRef}
    >
      <TextField
        autoComplete="username"
        errorMessage={fieldError}
        labelKey="AUTH_WORK_EMAIL_LABEL"
        onChange={(e) => setEmail(e.target.value)}
        placeholderKey="AUTH_WORK_EMAIL_PLACEHOLDER"
        required
        type="email"
        value={email}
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
        labelKey="AUTH_FORGOT_BUTTON"
        type="submit"
      />
      <Link
        className="text-sm font-medium text-primary hover:underline"
        href="/"
      >
        {getUiLabel("AUTH_BACK_TO_SIGN_IN")}
      </Link>
    </form>
  );
}
