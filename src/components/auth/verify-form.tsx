"use client";

import Link from "@/components/ui/app-link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import LabelButton from "@/components/ui/label-button";
import useUiLabels from "@/hooks/use-ui-label";
import useApiRequest from "@/hooks/use-api-request";
import useCountdown from "@/hooks/use-countdown";
import { ApiClientError } from "@/lib/api/client";
import { PORTAL_HOME } from "@/lib/auth/roles";
import type { PortalRole } from "@/lib/portal-role";
import OtpInput from "@/components/auth/otp-input";

const EMPTY = ["", "", "", "", "", ""];

export default function VerifyForm({ resendIn }: { resendIn: number }) {
  const router = useRouter();
  const { getUiLabel } = useUiLabels();
  const { execute, isLoading } = useApiRequest();
  const [boxes, setBoxes] = useState(EMPTY);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [focusSignal, setFocusSignal] = useState(0);
  const { left, restart } = useCountdown(resendIn);

  function fail(e: unknown) {
    if (!(e instanceof ApiClientError))
      return setError(getUiLabel("AUTH_GENERIC_ERROR"));
    const details = e.details as
      { attemptsLeft?: number; retryIn?: number } | undefined;
    switch (e.code) {
      case "otp_invalid":
        setError(
          getUiLabel("AUTH_OTP_INVALID_ERROR") +
            (details?.attemptsLeft !== undefined
              ? ` ${
                  details.attemptsLeft === 1
                    ? getUiLabel("AUTH_OTP_ATTEMPT_LEFT_ONE")
                    : getUiLabel("AUTH_OTP_ATTEMPTS_LEFT", {
                        count: details.attemptsLeft,
                      })
                }`
              : ""),
        );
        break;
      case "otp_locked":
        setError(
          getUiLabel("AUTH_OTP_LOCKED", {
            minutes: Math.max(1, Math.ceil((details?.retryIn ?? 900) / 60)),
          }),
        );
        break;
      case "role_forbidden":
      case "no_portal_access":
        setError(getUiLabel("AUTH_ROLE_FORBIDDEN"));
        break;
      case "account_deactivated":
        setError(getUiLabel("AUTH_ACCOUNT_DEACTIVATED"));
        break;
      case "unauthenticated":
        router.replace("/?reason=session");
        break;
      case "otp_send_limit":
      case "rate_limited":
      case "otp_resend_too_soon":
        setError(getUiLabel("ERR_RATE_LIMITED"));
        break;
      case "provider_unavailable":
        setError(getUiLabel("AUTH_OTP_DELIVERY_FAILED"));
        break;
      default:
        setError(getUiLabel("AUTH_GENERIC_ERROR"));
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (boxes.every((b) => !b))
      return setError(
        getUiLabel("COMMON_VALIDATION_ENTER", {
          field: getUiLabel("AUTH_OTP_GROUP_ARIA"),
        }),
      );
    if (boxes.some((b) => !b))
      return setError(getUiLabel("AUTH_OTP_INCOMPLETE_ERROR"));
    try {
      const result = await execute<{ role: PortalRole }>("/api/auth/verify", {
        method: "POST",
        body: { code: boxes.join("") },
      });
      router.replace(PORTAL_HOME[result.role]);
    } catch (e) {
      fail(e);
      setBoxes(EMPTY);
      setFocusSignal((n) => n + 1);
    }
  }

  async function handleResend() {
    setError("");
    try {
      const result = await execute<{ resendIn: number }>("/api/auth/resend", {
        method: "POST",
      });
      restart(result.resendIn);
      setBoxes(EMPTY);
      setFocusSignal((n) => n + 1);
      setNotice(getUiLabel("AUTH_RESEND_SENT"));
    } catch (e) {
      fail(e);
    }
  }

  return (
    <form className="mt-8 grid gap-5" noValidate onSubmit={handleSubmit}>
      <OtpInput
        boxes={boxes}
        describedBy="otp-feedback"
        disabled={isLoading}
        focusSignal={focusSignal}
        invalid={!!error}
        onChange={setBoxes}
      />
      <p className="text-xs text-muted-foreground">
        {getUiLabel("AUTH_VERIFY_NOTE")}
      </p>
      <div id="otp-feedback">
        {error ? (
          <p
            className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
            role="alert"
          >
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="text-sm text-success" role="status">
            {notice}
          </p>
        ) : null}
      </div>
      <LabelButton
        className="min-h-11 w-full"
        disabled={isLoading}
        isLoading={isLoading}
        labelKey="AUTH_VERIFY_BUTTON"
        type="submit"
      />
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <button
          className="font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
          disabled={left > 0 || isLoading}
          onClick={handleResend}
          type="button"
        >
          {left > 0
            ? getUiLabel("AUTH_RESEND_COUNTDOWN", { seconds: left })
            : getUiLabel("AUTH_RESEND_BUTTON")}
        </button>
        <Link className="font-medium text-primary hover:underline" href="/">
          {getUiLabel("AUTH_BACK_TO_SIGN_IN")}
        </Link>
      </div>
      <p className="text-xs text-muted-foreground">
        {getUiLabel("AUTH_OTP_NO_WHATSAPP_HINT")}
      </p>
    </form>
  );
}
