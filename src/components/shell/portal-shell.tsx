"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, LogOut, Menu, ShieldCheck, User } from "lucide-react";
import useUiLabels from "@/hooks/use-ui-label";
import { getNavigation } from "@/nav";
import { buildBreadcrumb, initialsOf } from "@/lib/portal-nav";
import { PORTAL_ROLE_LABEL_KEY, type PortalRole } from "@/lib/portal-role";
import Drawer from "@/components/ui/drawer";
import NavMenu from "@/components/shell/nav-menu";

export type ShellUser = {
  name: string;
  role: PortalRole;
  clinics: { name: string; city: string }[];
  /** `null`/`undefined` = unknown (failed to load): no status text is shown. */
  clinicOpen?: boolean | null;
};

type PortalShellProps = {
  user: ShellUser;
  /** Unread notifications; the bell shows a dot when above zero. Panel is FND-014. */
  unreadCount?: number;
  onBellClick?: () => void;
  bellExpanded?: boolean;
  /** Log out handler (FND-011). */
  onLogout: () => void;
  children: ReactNode;
};

function SidebarContent({
  onLogout,
  onNavigate,
  pathname,
  user,
}: {
  user: ShellUser;
  pathname: string;
  onLogout: () => void;
  onNavigate?: () => void;
}) {
  const { getUiLabel } = useUiLabels();
  const items = getNavigation(user.role);
  return (
    <div className="flex h-full flex-col gap-4 p-4">
      <div className="grid gap-1 rounded-lg bg-sidebar-accent/60 p-3 text-sidebar-foreground">
        <p className="font-semibold">{user.name}</p>
        <p className="text-sm">
          {getUiLabel(PORTAL_ROLE_LABEL_KEY[user.role])}
        </p>
        {user.clinicOpen === true || user.clinicOpen === false ? (
          <p className="text-xs">
            {getUiLabel(
              user.clinicOpen
                ? "SHELL_CLINIC_OPEN_BADGE"
                : "SHELL_CLINIC_CLOSED_BADGE",
            )}
          </p>
        ) : null}
        {user.clinics.length ? (
          <ul
            aria-label={getUiLabel("SHELL_CLINICS_ARIA")}
            className="mt-1 grid gap-0.5 text-xs"
          >
            {user.clinics.map((clinic) => (
              <li key={`${clinic.name}-${clinic.city}`}>
                {getUiLabel("SHELL_CLINIC_ITEM", {
                  clinic: clinic.name,
                  city: clinic.city,
                })}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <nav
        aria-label={getUiLabel("SHELL_SIDEBAR_ARIA")}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        <NavMenu items={items} onNavigate={onNavigate} pathname={pathname} />
      </nav>
      <Link
        className="flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        href="/settings/security"
        onClick={onNavigate}
      >
        <ShieldCheck aria-hidden="true" className="size-4" />
        {getUiLabel("SHELL_SECURITY_LINK")}
      </Link>
      <button
        className="flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        onClick={onLogout}
        type="button"
      >
        <LogOut aria-hidden="true" className="size-4" />
        {getUiLabel("SHELL_LOGOUT_BUTTON")}
      </button>
    </div>
  );
}

/**
 * Role-driven portal shell (FND-006): skip link, sidebar (drawer below 1024 px),
 * top bar with breadcrumb, bell, role chip and avatar, and the content region.
 * It only renders what it is given; role/route guarding is FND-012's job.
 */
export default function PortalShell({
  bellExpanded,
  children,
  onBellClick,
  onLogout,
  unreadCount = 0,
  user,
}: PortalShellProps) {
  const { getUiLabel } = useUiLabels();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  const crumb = buildBreadcrumb(getNavigation(user.role), pathname);
  const initials = initialsOf(user.name);

  // Move focus to the content on route change (not on first load).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    mainRef.current?.focus();
  }, [pathname]);

  const sidebar = (onNavigate?: () => void) => (
    <SidebarContent
      onLogout={onLogout}
      onNavigate={onNavigate}
      pathname={pathname}
      user={user}
    />
  );

  return (
    <div className="min-h-screen bg-background text-foreground lg:flex">
      <a
        className="sr-only z-[70] rounded-md bg-card px-4 py-2 text-sm font-medium focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:ring-2 focus:ring-ring"
        href="#main-content"
      >
        {getUiLabel("SHELL_SKIP_LINK")}
      </a>
      <aside className="sticky top-0 hidden h-screen w-72 shrink-0 bg-sidebar lg:block">
        {sidebar()}
      </aside>
      <Drawer
        className="bg-sidebar text-sidebar-foreground"
        closeLabel={getUiLabel("SHELL_MENU_CLOSE_ARIA")}
        onOpenChange={setMenuOpen}
        open={menuOpen}
        placement="left"
        title={getUiLabel("SHELL_SIDEBAR_ARIA")}
      >
        {sidebar(() => setMenuOpen(false))}
      </Drawer>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 items-center gap-3 border-b bg-card px-4">
          <button
            aria-label={getUiLabel("SHELL_MENU_OPEN_ARIA")}
            className="inline-flex size-11 items-center justify-center rounded-md hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:hidden"
            onClick={() => setMenuOpen(true)}
            type="button"
          >
            <Menu aria-hidden="true" className="size-5" />
          </button>
          <nav
            aria-label={getUiLabel("SHELL_BREADCRUMB_ARIA")}
            className="min-w-0 flex-1 truncate text-sm"
          >
            {crumb ? (
              <span aria-current="page" className="font-medium">
                {crumb.groupKey
                  ? getUiLabel("SHELL_BREADCRUMB_TRAIL", {
                      group: getUiLabel(crumb.groupKey),
                      screen: getUiLabel(crumb.screenKey),
                    })
                  : getUiLabel(crumb.screenKey)}
              </span>
            ) : null}
          </nav>
          <button
            aria-expanded={bellExpanded}
            aria-label={getUiLabel(
              unreadCount > 0 ? "SHELL_BELL_UNREAD_ARIA" : "SHELL_BELL_ARIA",
            )}
            className="relative inline-flex size-11 items-center justify-center rounded-md hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            onClick={onBellClick}
            type="button"
          >
            <Bell aria-hidden="true" className="size-5" />
            {unreadCount > 0 ? (
              <span
                aria-hidden="true"
                className="absolute top-2.5 right-2.5 size-2.5 rounded-full bg-destructive"
                data-testid="bell-dot"
              />
            ) : null}
          </button>
          <span className="hidden rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground sm:inline">
            {getUiLabel(PORTAL_ROLE_LABEL_KEY[user.role])}
          </span>
          <span
            aria-label={getUiLabel("SHELL_AVATAR_ARIA", { name: user.name })}
            className="inline-flex size-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
            role="img"
          >
            {initials || <User aria-hidden="true" className="size-4" />}
          </span>
        </header>
        <main
          className="min-w-0 flex-1 p-5 outline-none"
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
