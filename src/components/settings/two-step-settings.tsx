"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import LabelButton from "@/components/ui/label-button";
import PasswordField from "@/components/ui/password-field";
import OtpInput from "@/components/auth/otp-input";
import useUiLabels from "@/hooks/use-ui-label";
import useApiRequest from "@/hooks/use-api-request";
import useCountdown from "@/hooks/use-countdown";
import { ApiClientError } from "@/lib/api/client";

type Step = "idle" | "code" | "password";
type Challenge = { maskedMobile: string; resendIn: number };
const EMPTY = ["", "", "", "", "", ""];

/** 2-step verification on or off (FND-007 follow-up; auth.md "Portal: 2-step code on or off"). */
export default function TwoStepSettings({ initialOn }: { initialOn: boolean }) {
  const router = useRouter();
  const { getUiLabel } = useUiLabels();
  const { execute, isLoading } = useApiRequest();
  const [on, setOn] = useState(initialOn);
  const [step, setStep] = useState<Step>("idle");
  const [mask, setMask] = useState("");
  const [boxes, setBoxes] = useState(EMPTY);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [focusSignal, setFocusSignal] = useState(0);
  const { left, restart } = useCountdown(0);

  function fail(e: unknown) {
    if (!(e instanceof ApiClientError))
      return setError(getUiLabel("AUTH_GENERIC_ERROR"));
    const details = e.details as
      { attemptsLeft?: number; retryIn?: number } | undefined;
    switch (e.code) {
      case "unauthenticated":
      case "session_idle":
      case "session_expired":
      case "refresh_invalid":
        router.replace("/?reason=session");
        break;
      case "conflict":
        // Already on: show it as on.
        setOn(true);
        setStep("idle");
        break;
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
      case "account_locked":
        setError(
          getUiLabel("AUTH_OTP_LOCKED", {
            minutes: Math.max(1, Math.ceil((details?.retryIn ?? 900) / 60)),
          }),
        );
        break;
      case "invalid_credentials":
        setError(
          details?.attemptsLeft === 1
            ? getUiLabel("AUTH_INVALID_CREDENTIALS_ONE")
            : getUiLabel("AUTH_INVALID_CREDENTIALS", {
                count: details?.attemptsLeft ?? 0,
              }),
        );
        break;
      case "rate_limited":
      case "otp_send_limit":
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

  async function start() {
    setError("");
    setNotice("");
    try {
      const result = await execute<Challenge>("/api/auth/two-step", {
        method: "POST",
        body: { action: "start" },
      });
      setMask(result.maskedMobile);
      restart(result.resendIn);
      setBoxes(EMPTY);
      setStep("code");
      setFocusSignal((n) => n + 1);
    } catch (e) {
      fail(e);
    }
  }

  async function enable(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (boxes.every((b) => !b))
      return setError(
        getUiLabel("COMMON_VALIDATION_ENTER", {
          field: getUiLabel("AUTH_OTP_GROUP_ARIA"),
        }),
      );
    if (boxes.some((b) => !b))
      return setError(getUiLabel("AUTH_OTP_INCOMPLETE_ERROR"));
    try {
      await execute("/api/auth/two-step", {
        method: "POST",
        body: { action: "enable", code: boxes.join("") },
      });
      setOn(true);
      setStep("idle");
      setNotice(getUiLabel("AUTH_TWO_STEP_ENABLED"));
    } catch (e) {
      fail(e);
      setBoxes(EMPTY);
      setFocusSignal((n) => n + 1);
    }
  }

  async function disable(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!password)
      return setError(
        getUiLabel("COMMON_VALIDATION_ENTER", {
          field: getUiLabel("COMMON_FIELD_PASSWORD_LABEL"),
        }),
      );
    try {
      await execute("/api/auth/two-step", {
        method: "POST",
        body: { action: "disable", password },
      });
      setOn(false);
      setStep("idle");
      setNotice(getUiLabel("AUTH_TWO_STEP_DISABLED"));
    } catch (e) {
      fail(e);
    } finally {
      setPassword("");
    }
  }

  const feedback = (
    <div aria-live="polite">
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
  );

  return (
    <section
      aria-labelledby="two-step-title"
      className="grid max-w-xl grid-cols-[minmax(0,1fr)] gap-5 rounded-2xl border border-border bg-card p-6"
    >
      <div className="grid gap-1">
        <h1 className="text-xl font-semibold" id="two-step-title">
          {getUiLabel("AUTH_TWO_STEP_TITLE")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {getUiLabel("AUTH_TWO_STEP_DESCRIPTION")}
        </p>
      </div>
      <p className="text-sm font-medium" data-testid="two-step-status">
        {getUiLabel(
          on ? "AUTH_TWO_STEP_STATUS_ON" : "AUTH_TWO_STEP_STATUS_OFF",
        )}
      </p>

      {step === "idle" ? (
        <>
          {feedback}
          <div>
            <LabelButton
              disabled={isLoading}
              isLoading={isLoading}
              labelKey={on ? "AUTH_TWO_STEP_TURN_OFF" : "AUTH_TWO_STEP_TURN_ON"}
              onClick={on ? () => setStep("password") : start}
              type="button"
              variant={on ? "outline" : "default"}
            />
          </div>
        </>
      ) : null}

      {step === "code" ? (
        <form
          className="grid grid-cols-[minmax(0,1fr)] gap-4"
          noValidate
          onSubmit={enable}
        >
          <p className="text-sm text-muted-foreground">
            {getUiLabel("AUTH_TWO_STEP_CODE_SENT", { maskedNumber: mask })}
          </p>
          <OtpInput
            boxes={boxes}
            describedBy="two-step-feedback"
            disabled={isLoading}
            focusSignal={focusSignal}
            invalid={!!error}
            onChange={setBoxes}
          />
          <div id="two-step-feedback">{feedback}</div>
          <div className="flex flex-wrap items-center gap-3">
            <LabelButton
              disabled={isLoading}
              isLoading={isLoading}
              labelKey="AUTH_TWO_STEP_CONFIRM"
              type="submit"
            />
            <button
              className="text-sm font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
              disabled={left > 0 || isLoading}
              onClick={start}
              type="button"
            >
              {left > 0
                ? getUiLabel("AUTH_RESEND_COUNTDOWN", { seconds: left })
                : getUiLabel("AUTH_RESEND_BUTTON")}
            </button>
            <button
              className="text-sm font-medium text-muted-foreground hover:underline"
              onClick={() => {
                setStep("idle");
                setError("");
              }}
              type="button"
            >
              {getUiLabel("COMMON_CANCEL")}
            </button>
          </div>
        </form>
      ) : null}

      {step === "password" ? (
        <form className="grid gap-4" noValidate onSubmit={disable}>
          <PasswordField
            autoComplete="current-password"
            labelKey="COMMON_FIELD_PASSWORD_LABEL"
            placeholderKey="COMMON_FIELD_PASSWORD_PLACEHOLDER"
            onChange={(e) => setPassword(e.target.value)}
            required
            value={password}
          />
          {feedback}
          <div className="flex flex-wrap items-center gap-3">
            <LabelButton
              disabled={isLoading}
              isLoading={isLoading}
              labelKey="AUTH_TWO_STEP_CONFIRM_OFF"
              type="submit"
            />
            <button
              className="text-sm font-medium text-muted-foreground hover:underline"
              onClick={() => {
                setStep("idle");
                setError("");
                setPassword("");
              }}
              type="button"
            >
              {getUiLabel("COMMON_CANCEL")}
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
