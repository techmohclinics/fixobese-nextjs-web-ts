"use client";

import Link from "@/components/ui/app-link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AuthCard from "@/components/auth/auth-card";
import NewPasswordForm from "@/components/auth/new-password-form";
import useApiRequest from "@/hooks/use-api-request";
import useLinkToken from "@/hooks/use-link-token";
import useUiLabels from "@/hooks/use-ui-label";
import { ApiClientError } from "@/lib/api/client";

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { getUiLabel } = useUiLabels();
  const token = useLinkToken();
  const { execute, isLoading } = useApiRequest();
  const [error, setError] = useState("");
  const [linkInvalid, setLinkInvalid] = useState(false);
  const [checked, setChecked] = useState(false);

  // Check the link when the page opens (guide: auth.reset_inspect). Only a definite "invalid"
  // blocks the form; if the check itself fails, the reset still checks the link.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    execute("/api/auth/reset-password", { method: "POST", body: { token } })
      .catch((e) => {
        if (
          !cancelled &&
          e instanceof ApiClientError &&
          e.code === "reset_link_invalid"
        )
          setLinkInvalid(true);
      })
      .finally(() => !cancelled && setChecked(true));
    return () => {
      cancelled = true;
    };
  }, [token, execute]);

  async function submit(password: string) {
    setError("");
    try {
      await execute("/api/auth/reset-password", {
        method: "POST",
        body: { token, password },
      });
      router.replace("/?reason=password-reset");
    } catch (e) {
      if (e instanceof ApiClientError && e.code === "reset_link_invalid")
        setLinkInvalid(true);
      else if (e instanceof ApiClientError && e.code === "rate_limited")
        setError(getUiLabel("ERR_RATE_LIMITED"));
      else setError(getUiLabel("ERR_UNKNOWN"));
    }
  }

  if (token === undefined) return <AuthCard titleKey="AUTH_RESET_TITLE" />;
  if (!token || linkInvalid) {
    return (
      <AuthCard titleKey="AUTH_RESET_TITLE">
        <p
          className="mt-6 rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {getUiLabel("AUTH_RESET_LINK_INVALID")}
        </p>
        <Link
          className="mt-4 inline-block text-sm font-medium text-primary hover:underline"
          href="/forgot-password"
        >
          {getUiLabel("AUTH_REQUEST_NEW_LINK")}
        </Link>
      </AuthCard>
    );
  }
  if (!checked) {
    return (
      <AuthCard titleKey="AUTH_RESET_TITLE">
        <p className="mt-6 text-sm text-muted-foreground" role="status">
          {getUiLabel("AUTH_CHECKING_LINK")}
        </p>
      </AuthCard>
    );
  }
  return (
    <AuthCard
      subtitle={getUiLabel("AUTH_RESET_SUBTITLE")}
      titleKey="AUTH_RESET_TITLE"
    >
      <NewPasswordForm
        error={error}
        isLoading={isLoading}
        onSubmit={submit}
        submitLabelKey="AUTH_RESET_BUTTON"
      />
    </AuthCard>
  );
}
