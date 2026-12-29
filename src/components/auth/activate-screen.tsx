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
import { PORTAL_HOME } from "@/lib/auth/roles";
import { PORTAL_ROLE_LABEL_KEY, type PortalRole } from "@/lib/portal-role";

type Invite = { fullName: string; email: string; roles: PortalRole[] };

export default function ActivateScreen() {
  const router = useRouter();
  const { getUiLabel } = useUiLabels();
  const token = useLinkToken();
  const { execute, isLoading } = useApiRequest();
  const [invite, setInvite] = useState<Invite | null | undefined>(undefined);
  const [error, setError] = useState("");

  useEffect(() => {
    if (token === undefined) return;
    if (!token) {
      // No token in the link: the same screen as an expired one.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setInvite(null);
      return;
    }
    let cancelled = false;
    execute<Invite>("/api/auth/invite", { method: "POST", body: { token } })
      .then((data) => !cancelled && setInvite(data))
      .catch(() => !cancelled && setInvite(null));
    return () => {
      cancelled = true;
    };
  }, [token, execute]);

  async function submit(password: string) {
    setError("");
    try {
      const result = await execute<{
        status: "verification_required" | "signed_in";
        role?: PortalRole;
      }>("/api/auth/invite", { method: "POST", body: { token, password } });
      router.replace(
        result.status === "signed_in" && result.role
          ? PORTAL_HOME[result.role]
          : "/verify",
      );
    } catch (e) {
      if (e instanceof ApiClientError && e.code === "invite_expired")
        setInvite(null);
      else if (
        e instanceof ApiClientError &&
        ["rate_limited", "otp_send_limit", "otp_resend_too_soon"].includes(
          e.code,
        )
      )
        setError(getUiLabel("ERR_RATE_LIMITED"));
      else if (e instanceof ApiClientError && e.code === "provider_unavailable")
        setError(getUiLabel("AUTH_OTP_DELIVERY_FAILED"));
      else setError(getUiLabel("ERR_UNKNOWN"));
    }
  }

  if (invite === undefined) {
    return (
      <AuthCard titleKey="AUTH_ACTIVATE_TITLE">
        <p className="mt-6 text-sm text-muted-foreground" role="status">
          {getUiLabel("AUTH_CHECKING_LINK")}
        </p>
      </AuthCard>
    );
  }
  if (invite === null) {
    return (
      <AuthCard titleKey="AUTH_ACTIVATE_TITLE">
        <p
          className="mt-6 rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {getUiLabel("AUTH_INVITE_EXPIRED")}
        </p>
        {/* Someone who set a password but never finished the code step lands here too. */}
        <Link
          className="mt-4 inline-block text-sm font-medium text-primary hover:underline"
          href="/"
        >
          {getUiLabel("AUTH_ALREADY_ACTIVATED")}
        </Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard
      subtitle={getUiLabel("AUTH_ACTIVATE_SUBTITLE")}
      titleKey="AUTH_ACTIVATE_TITLE"
    >
      <dl className="mt-6 grid gap-3 rounded-lg border border-border p-4 text-sm">
        <div>
          <dt className="text-muted-foreground">
            {getUiLabel("AUTH_ACTIVATE_NAME")}
          </dt>
          <dd className="font-medium">{invite.fullName}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">
            {getUiLabel("AUTH_ACTIVATE_EMAIL")}
          </dt>
          <dd className="font-medium">{invite.email}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">
            {getUiLabel("AUTH_ACTIVATE_ROLE")}
          </dt>
          <dd className="font-medium">
            {invite.roles
              .map((r) => getUiLabel(PORTAL_ROLE_LABEL_KEY[r]))
              .join(", ")}
          </dd>
        </div>
      </dl>
      <NewPasswordForm
        error={error}
        isLoading={isLoading}
        onSubmit={submit}
        submitLabelKey="AUTH_ACTIVATE_BUTTON"
      />
    </AuthCard>
  );
}
