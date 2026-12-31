"use client";

import { useEffect, useState } from "react";
import Alert from "@/components/ui/alert";
import useUiLabels from "@/hooks/use-ui-label";
import type { PlainUiLabelKey } from "@/types";

const REASONS: Record<
  string,
  { key: PlainUiLabelKey; variant: "success" | "warning" }
> = {
  "password-reset": { key: "AUTH_RESET_SUCCESS", variant: "success" },
  timeout: { key: "AUTH_IDLE_TIMEOUT", variant: "warning" },
  session: { key: "AUTH_SESSION_ENDED", variant: "warning" },
  deactivated: { key: "AUTH_ACCOUNT_DEACTIVATED", variant: "warning" },
};

/** Shows the `?reason=` message once and removes it from the address bar (FND-007 AC-11). */
export default function SignInBanner() {
  const { getUiLabel } = useUiLabels();
  const [reason, setReason] = useState<string | null>(null);
  useEffect(() => {
    const url = new URL(window.location.href);
    const value = url.searchParams.get("reason");
    if (!value) return;
    url.searchParams.delete("reason");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    // One-time read of the address bar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReason(value);
  }, []);
  const entry = reason ? REASONS[reason] : undefined;
  if (!entry) return null;
  return (
    <Alert className="mt-6" variant={entry.variant}>
      {getUiLabel(entry.key)}
    </Alert>
  );
}
