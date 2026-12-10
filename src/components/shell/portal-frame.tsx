"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import IdleWarning from "@/components/shell/idle-warning";
import PortalShell, { type ShellUser } from "@/components/shell/portal-shell";

const CHANNEL = "fixobese-auth";

/** Shell wired to logout, with cross-tab sign-out (FND-011 AC-5). */
export default function PortalFrame({
  user,
  children,
}: {
  user: ShellUser;
  children: ReactNode;
}) {
  const router = useRouter();

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = (event) => {
      if (event.data === "signed-out") router.replace("/?reason=session");
    };
    return () => channel.close();
  }, [router]);

  async function logout() {
    // The cookies are cleared by the server even if the ERP call fails.
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel(CHANNEL);
      channel.postMessage("signed-out");
      channel.close();
    }
    router.replace("/");
  }

  return (
    <PortalShell onLogout={logout} user={user}>
      {children}
      <IdleWarning />
    </PortalShell>
  );
}
