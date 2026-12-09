"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import LabelButton from "@/components/ui/label-button";
import TextField from "@/components/ui/text-field";
import Checkbox from "@/components/ui/checkbox";
import { createSignInSchema } from "@/lib/validation";
import useUiLabels from "@/hooks/use-ui-label";
import useApiRequest from "@/hooks/use-api-request";
import { ApiClientError } from "@/lib/api/client";

export default function SignInForm() {
  const router = useRouter();
  const { getUiLabel, portalRole } = useUiLabels();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [keepSignedIn, setKeepSignedIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { execute, isLoading } = useApiRequest();
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const schema = createSignInSchema(getUiLabel);
    const parsed = schema.safeParse({
      email: email.trim().toLowerCase(),
      password,
      keepSignedIn,
    });

    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: errors.email?.[0],
        password: errors.password?.[0],
      });
      return;
    }

    setFieldErrors({});
    try {
      const result = await execute<{ status: "verification_required" }>(
        "/api/auth/sign-in",
        {
          method: "POST",
          body: parsed.data,
        },
      );

      if (result.status === "verification_required") {
        router.push("/verify");
      }
    } catch (requestError) {
      if (!(requestError instanceof ApiClientError)) {
        setError(getUiLabel("AUTH_GENERIC_ERROR"));
        return;
      }

      switch (requestError.code) {
        case "invalid_credentials": {
          const details = requestError.details as
            { attemptsLeft?: number } | undefined;
          setError(
            getUiLabel("AUTH_INVALID_CREDENTIALS", {
              count: details?.attemptsLeft ?? 0,
            }),
          );
          break;
        }
        case "locked":
          setError(getUiLabel("AUTH_ACCOUNT_LOCKED"));
          break;
        case "deactivated":
          setError(getUiLabel("AUTH_ACCOUNT_DEACTIVATED"));
          break;
        case "role_forbidden":
          setError(getUiLabel("AUTH_ROLE_FORBIDDEN", { role: portalRole }));
          break;
        default:
          setError(getUiLabel("AUTH_GENERIC_ERROR"));
      }
    }
  }

  return (
    <form className="mt-8 grid gap-5" onSubmit={handleSubmit}>
      <TextField
        autoComplete="username"
        errorMessage={fieldErrors.email}
        labelKey="AUTH_WORK_EMAIL_LABEL"
        onChange={(event) => setEmail(event.target.value)}
        placeholderKey="AUTH_WORK_EMAIL_PLACEHOLDER"
        required
        type="email"
        value={email}
      />
      <div className="relative">
        <TextField
          autoComplete="current-password"
          className="pr-24"
          errorMessage={fieldErrors.password}
          labelKey="AUTH_PASSWORD_LABEL"
          onChange={(event) => setPassword(event.target.value)}
          placeholderKey="AUTH_PASSWORD_PLACEHOLDER"
          required
          type={showPassword ? "text" : "password"}
          value={password}
        />
        <button
          aria-label={getUiLabel(
            showPassword ? "AUTH_HIDE_PASSWORD" : "AUTH_SHOW_PASSWORD",
          )}
          className="absolute top-9 right-3 min-h-11 px-2 text-sm font-medium text-primary"
          onClick={() => setShowPassword((current) => !current)}
          type="button"
        >
          {getUiLabel(
            showPassword ? "AUTH_HIDE_PASSWORD" : "AUTH_SHOW_PASSWORD",
          )}
        </button>
      </div>
      <Checkbox
        checked={keepSignedIn}
        className="size-4"
        label={getUiLabel("AUTH_KEEP_SIGNED_IN")}
        onChange={(event) => setKeepSignedIn(event.target.checked)}
      />
      {error ? (
        <p
          aria-live="polite"
          className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      <LabelButton
        className="min-h-11 w-full"
        isLoading={isLoading}
        disabled={isLoading}
        labelKey="AUTH_SIGN_IN_BUTTON"
        type="submit"
      />
      <div className="flex flex-wrap justify-between gap-3 text-sm">
        <a
          className="font-medium text-primary hover:underline"
          href="/forgot-password"
        >
          {getUiLabel("AUTH_FORGOT_PASSWORD")}
        </a>
        <a
          className="font-medium text-primary hover:underline"
          href="/activate-invite"
        >
          {getUiLabel("AUTH_ACTIVATE_INVITE")}
        </a>
      </div>
    </form>
  );
}
