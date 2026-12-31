"use client";

import Link from "@/components/ui/app-link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import LabelButton from "@/components/ui/label-button";
import TextField from "@/components/ui/text-field";
import PasswordField from "@/components/ui/password-field";
import { focusFirstInvalid } from "@/lib/focus-invalid";
import Checkbox from "@/components/ui/checkbox";
import { createSignInSchema } from "@/lib/validation";
import useUiLabels from "@/hooks/use-ui-label";
import useApiRequest from "@/hooks/use-api-request";
import { ApiClientError } from "@/lib/api/client";
import type { PortalRole } from "@/lib/portal-role";
import { PORTAL_HOME } from "@/lib/auth/roles";

/** One shared sign-in page: the portal is chosen from the person's roles unless one is passed. */
export default function SignInForm({ portal }: { portal?: PortalRole }) {
  const router = useRouter();
  const { getUiLabel } = useUiLabels();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [keepSignedIn, setKeepSignedIn] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const { execute, isLoading } = useApiRequest();
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  useEffect(() => {
    if (fieldErrors.email || fieldErrors.password) {
      focusFirstInvalid(formRef.current);
    }
  }, [fieldErrors]);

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
      const result = await execute<{
        status: "verification_required" | "signed_in";
        role?: PortalRole;
      }>("/api/auth/sign-in", {
        method: "POST",
        body: { ...parsed.data, portal },
      });

      if (result.status === "verification_required") {
        router.push("/verify");
      } else if (result.status === "signed_in" && result.role) {
        // 2-step code is off for this person: the session already started.
        router.replace(PORTAL_HOME[result.role]);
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
            details?.attemptsLeft === 1
              ? getUiLabel("AUTH_INVALID_CREDENTIALS_ONE")
              : getUiLabel("AUTH_INVALID_CREDENTIALS", {
                  count: details?.attemptsLeft ?? 0,
                }),
          );
          break;
        }
        case "account_locked":
          setError(getUiLabel("AUTH_ACCOUNT_LOCKED"));
          break;
        case "otp_locked": {
          // The code lock is not cleared by a password reset (ERP answer, 23 Dec): say how long to wait.
          const details = requestError.details as
            { retryIn?: number } | undefined;
          setError(
            getUiLabel("AUTH_OTP_LOCKED", {
              minutes: Math.max(1, Math.ceil((details?.retryIn ?? 900) / 60)),
            }),
          );
          break;
        }
        case "account_deactivated":
          setError(getUiLabel("AUTH_ACCOUNT_DEACTIVATED"));
          break;
        case "no_portal_access":
        case "role_forbidden":
          setError(getUiLabel("AUTH_ROLE_FORBIDDEN"));
          break;
        case "rate_limited":
        case "otp_send_limit":
        case "otp_resend_too_soon":
          setError(getUiLabel("ERR_RATE_LIMITED"));
          break;
        default:
          setError(getUiLabel("AUTH_GENERIC_ERROR"));
      }
    }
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
        errorMessage={fieldErrors.email}
        labelKey="AUTH_WORK_EMAIL_LABEL"
        onChange={(event) => setEmail(event.target.value)}
        placeholderKey="AUTH_WORK_EMAIL_PLACEHOLDER"
        required
        type="email"
        value={email}
      />
      <PasswordField
        errorMessage={fieldErrors.password}
        labelKey="AUTH_PASSWORD_LABEL"
        onChange={(event) => setPassword(event.target.value)}
        placeholderKey="AUTH_PASSWORD_PLACEHOLDER"
        required
        value={password}
      />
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
        <Link
          className="font-medium text-primary hover:underline"
          href="/forgot-password"
        >
          {getUiLabel("AUTH_FORGOT_PASSWORD")}
        </Link>
        {/* Hidden for now: "Activate an Invite Link". Restore by uncommenting.
        <Link
          className="font-medium text-primary hover:underline"
          href="/activate"
        >
          {getUiLabel("AUTH_ACTIVATE_INVITE")}
        </Link>
        */}
      </div>
    </form>
  );
}
