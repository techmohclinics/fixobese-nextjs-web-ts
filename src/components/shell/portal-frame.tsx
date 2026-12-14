"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import NotificationsPanel from "@/components/shell/notifications-panel";
import useNotifications from "@/hooks/use-notifications";
import { notificationsApi } from "@/lib/notifications-client";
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
  const notifications = useNotifications(notificationsApi);
  const [panelOpen, setPanelOpen] = useState(false);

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
    <PortalShell
      bellExpanded={panelOpen}
      onBellClick={() => setPanelOpen(true)}
      onLogout={logout}
      unreadCount={notifications.unreadCount}
      user={user}
    >
      {children}
      <NotificationsPanel
        onNavigate={(href) => router.push(href)}
        onOpenChange={setPanelOpen}
        open={panelOpen}
        role={user.role}
        state={notifications}
      />
      <IdleWarning />
    </PortalShell>
  );
}
