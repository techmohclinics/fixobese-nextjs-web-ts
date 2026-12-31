"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import Link from "@/components/ui/app-link";
import { usePathname } from "next/navigation";
import BrandMark from "@/components/brand/brand-mark";
import { Bell, LogOut, Menu, ShieldCheck, User } from "lucide-react";
import useUiLabels from "@/hooks/use-ui-label";
import useClinicOpen from "@/hooks/use-clinic-open";
import { getNavigation } from "@/nav";
import { buildBreadcrumb, initialsOf } from "@/lib/portal-nav";
import { PORTAL_ROLE_LABEL_KEY, type PortalRole } from "@/lib/portal-role";
import Drawer from "@/components/ui/drawer";
import ClinicSelect, { clinicText } from "@/components/shell/clinic-select";
import AdminClinicSelect from "@/components/shell/admin-clinic-select";
import {
  ClinicContext,
  makeClinicValue,
} from "@/components/shell/clinic-context";
import { resolveSelection, type ContextClinic } from "@/lib/clinic-context";
import NavMenu from "@/components/shell/nav-menu";

/** Roles that use the navy frame (Figma "Admin home"). */
const NAVY_ROLES: PortalRole[] = ["endocrinologist", "admin"];
const CLINIC_KEY = "fixobese-active-clinic";
/** Admin clinic context: a clinic id, or "*" for all (a per-browser choice, no personal data). */
const CONTEXT_KEY = "fixobese-clinic-context";
const clinicListeners = new Set<() => void>();
function subscribeClinic(listener: () => void) {
  clinicListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    clinicListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
function readContext() {
  return window.localStorage.getItem(CONTEXT_KEY);
}
function readClinic() {
  const value = Number(window.localStorage.getItem(CLINIC_KEY));
  return Number.isInteger(value) && value > 0 ? value : 0;
}

export type ShellUser = {
  name: string;
  role: PortalRole;
  /** Every portal the person holds (roles), primary first; the menu shows the items of all of them. */
  portals?: PortalRole[];
  /** `me.capabilities`; the menu shows only what these allow. */
  capabilities?: string[];
  clinics: { name: string; city: string }[];
  /** `null`/`undefined` = unknown (failed to load): no status text is shown. */
  clinicOpen?: boolean | null;
  /**
   * Admin portal clinic context (ADM-006): the clinics to choose from (the user's linked clinics). Replaces the plain
   * clinic list in the sidebar and provides `useClinicContext()` to screens.
   */
  clinicScope?: { clinics: ContextClinic[] };
};

type PortalShellProps = {
  user: ShellUser;
  /** Unread notifications; the bell shows a dot when above zero. Panel is FND-014. */
  unreadCount?: number;
  onBellClick?: () => void;
  bellExpanded?: boolean;
  /** Log out handler (FND-011). */
  onLogout: () => void;
  /** Called when staff with several clinics pick another one (index into `user.clinics`). */
  onClinicChange?: (index: number) => void;
  children: ReactNode;
};

function SidebarContent({
  activeClinic,
  contextValue,
  onContextChange,
  onClinicChange,
  onLogout,
  onNavigate,
  pathname,
  user,
}: {
  user: ShellUser;
  contextValue: string;
  onContextChange: (value: string) => void;
  pathname: string;
  activeClinic: number;
  onClinicChange: (index: number) => void;
  onLogout: () => void;
  onNavigate?: () => void;
}) {
  const { getUiLabel } = useUiLabels();
  const items = getNavigation(user.portals ?? user.role, user.capabilities);
  return (
    <div className="flex h-full flex-col gap-4 p-4">
      <div className="grid gap-1 rounded-xl border-[0.5px] border-[color:var(--profile-border)] bg-[var(--profile-bg)] p-3 text-[var(--profile-fg)]">
        <div className="flex items-center gap-3">
          {NAVY_ROLES.includes(user.role) ? (
            <span
              aria-hidden="true"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#edf7fe] text-xs font-semibold text-primary"
            >
              {initialsOf(user.name)}
            </span>
          ) : null}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs opacity-80">
              {getUiLabel(PORTAL_ROLE_LABEL_KEY[user.role])}
            </p>
          </div>
        </div>
        {user.clinicOpen === true || user.clinicOpen === false ? (
          <p className="text-xs">
            {getUiLabel(
              user.clinicOpen
                ? "SHELL_CLINIC_OPEN_BADGE"
                : "SHELL_CLINIC_CLOSED_BADGE",
            )}
          </p>
        ) : null}
        {user.clinicScope ? (
          user.clinicScope.clinics.length > 0 ? (
            <AdminClinicSelect
              clinics={user.clinicScope.clinics}
              onChange={onContextChange}
              value={contextValue}
            />
          ) : null
        ) : user.clinics.length > 1 ? (
          <ClinicSelect
            clinics={user.clinics}
            onChange={onClinicChange}
            value={activeClinic}
          />
        ) : user.clinics.length === 1 ? (
          <p className="mt-1 rounded-lg border border-[color:var(--profile-border)] px-3 py-2 text-sm">
            {clinicText(getUiLabel, user.clinics[0])}
          </p>
        ) : null}
      </div>
      <nav
        aria-label={getUiLabel("SHELL_SIDEBAR_ARIA")}
        className="min-h-0 flex-1 [scrollbar-width:thin] [scrollbar-color:var(--sidebar-heading)_transparent] overflow-y-auto"
      >
        <NavMenu items={items} onNavigate={onNavigate} pathname={pathname} />
      </nav>
      <Link
        className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-[var(--sidebar-item)] hover:bg-[var(--sidebar-hover)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        href="/settings/security"
        onClick={onNavigate}
      >
        <ShieldCheck aria-hidden="true" className="size-4" />
        {getUiLabel("SHELL_SECURITY_LINK")}
      </Link>
      <div className="border-t border-[color:var(--sidebar-rule)] pt-3">
        <button
          className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-[var(--logout-fg)] hover:bg-[var(--sidebar-hover)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          onClick={onLogout}
          type="button"
        >
          <LogOut aria-hidden="true" className="size-4" />
          {getUiLabel("SHELL_LOGOUT_BUTTON")}
        </button>
      </div>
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
  onClinicChange,
  onLogout,
  unreadCount = 0,
  user,
}: PortalShellProps) {
  const { getUiLabel } = useUiLabels();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  // The drawer is for narrow screens only: when the window grows to the desktop size (where the
  // side menu is always shown) it closes by itself instead of covering the menu.
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const close = () => {
      if (wide.matches) setMenuOpen(false);
    };
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);
  const saved = useSyncExternalStore(subscribeClinic, readClinic, () => 0);
  const activeClinic = saved < user.clinics.length ? saved : 0;
  const storedContext = useSyncExternalStore(
    subscribeClinic,
    readContext,
    () => null,
  );
  const scope = user.clinicScope;
  const contextValue = scope
    ? resolveSelection(storedContext, scope.clinics)
    : "";
  const clinicValue = makeClinicValue(contextValue, scope?.clinics ?? []);
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  const crumb = buildBreadcrumb(
    getNavigation(user.portals ?? user.role, user.capabilities),
    pathname,
  );
  const initials = initialsOf(user.name);

  function chooseContext(value: string) {
    window.localStorage.setItem(CONTEXT_KEY, value);
    clinicListeners.forEach((listener) => listener());
  }

  function chooseClinic(index: number) {
    window.localStorage.setItem(CLINIC_KEY, String(index));
    clinicListeners.forEach((listener) => listener());
    onClinicChange?.(index);
  }

  // The drawer renders in a portal, so the role theme is also set on <html>.
  useEffect(() => {
    document.documentElement.dataset.portalTheme = user.role;
    return () => {
      delete document.documentElement.dataset.portalTheme;
    };
  }, [user.role]);

  // Move focus to the content on route change (not on first load).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    mainRef.current?.focus();
  }, [pathname]);

  const clinicOpen = useClinicOpen(user.clinicOpen, menuOpen);
  const sidebarUser = { ...user, clinicOpen };

  const sidebar = (onNavigate?: () => void) => (
    <SidebarContent
      activeClinic={activeClinic}
      contextValue={contextValue}
      onContextChange={chooseContext}
      onClinicChange={chooseClinic}
      onLogout={onLogout}
      onNavigate={onNavigate}
      pathname={pathname}
      user={sidebarUser}
    />
  );

  return (
    <div
      className="grid min-h-screen grid-cols-[minmax(0,1fr)] grid-rows-[4rem_1fr] text-foreground lg:grid-cols-[17rem_minmax(0,1fr)]"
      data-portal-theme={user.role}
      style={{ background: "var(--shell-bg)" }}
    >
      <a
        className="sr-only z-[70] rounded-md bg-card px-4 py-2 text-sm font-medium focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:ring-2 focus:ring-ring"
        href="#main-content"
      >
        {getUiLabel("SHELL_SKIP_LINK")}
      </a>
      <aside
        className={`sticky top-0 ml-4 hidden h-[calc(100vh-5rem)] w-64 shrink-0 self-start overflow-hidden rounded-2xl bg-sidebar ${NAVY_ROLES.includes(user.role) ? "" : "border border-[color:var(--sidebar-border)]"} lg:col-start-1 lg:row-start-2 lg:block`}
      >
        {sidebar()}
      </aside>
      <Drawer
        className="text-sidebar-foreground [background:var(--shell-bg)]"
        closeLabel={getUiLabel("SHELL_MENU_CLOSE_ARIA")}
        onOpenChange={setMenuOpen}
        open={menuOpen}
        placement="left"
        theme={user.role}
        title={getUiLabel("SHELL_SIDEBAR_ARIA")}
      >
        {sidebar(() => setMenuOpen(false))}
      </Drawer>
      <header className="flex h-16 shrink-0 items-center gap-2 px-3 text-[var(--topbar-fg)] sm:gap-3 sm:px-6 lg:col-span-2">
        <button
          aria-label={getUiLabel("SHELL_MENU_OPEN_ARIA")}
          className="inline-flex size-11 items-center justify-center rounded-md hover:bg-black/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:hidden"
          onClick={() => setMenuOpen(true)}
          type="button"
        >
          <Menu aria-hidden="true" className="size-5" />
        </button>
        <span className="inline-flex h-10 shrink-0 items-center">
          <BrandMark
            className="h-9 w-auto"
            light={NAVY_ROLES.includes(user.role)}
          />
          <span className="sr-only">{getUiLabel("SHELL_BRAND_NAME")}</span>
        </span>
        <nav
          aria-label={getUiLabel("SHELL_BREADCRUMB_ARIA")}
          className="min-w-0 flex-1 truncate pl-2 text-sm text-[var(--topbar-muted)] sm:pl-4"
        >
          {crumb ? (
            <span
              aria-current="page"
              className="font-semibold text-[var(--topbar-fg)]"
            >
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
          className="relative inline-flex size-11 items-center justify-center rounded-md hover:bg-black/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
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
        <span className="hidden items-center gap-2 rounded-full border border-[color:var(--chip-border)] bg-[var(--chip-bg)] px-3 py-1 text-sm font-medium text-[var(--chip-fg)] sm:inline-flex">
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-[var(--chip-dot)]"
          />
          {getUiLabel(PORTAL_ROLE_LABEL_KEY[user.role])}
        </span>
        <span
          aria-label={getUiLabel("SHELL_AVATAR_ARIA", { name: user.name })}
          className="inline-flex size-8 items-center justify-center rounded-full bg-[var(--avatar-bg)] text-xs font-semibold text-[var(--avatar-fg)]"
          role="img"
        >
          {initials || <User aria-hidden="true" className="size-4" />}
        </span>
      </header>
      <main
        className="mx-4 min-w-0 rounded-t-3xl bg-card p-6 outline-none lg:col-start-2 lg:row-start-2 lg:mx-0 lg:rounded-tl-3xl lg:rounded-tr-none lg:rounded-br-none"
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
      >
        {scope && scope.clinics.length === 0 ? (
          <p className="text-sm text-muted-foreground" role="status">
            {getUiLabel("ADMIN_CLINIC_NONE_LINKED_EMPTY")}
          </p>
        ) : (
          <ClinicContext.Provider value={clinicValue}>
            {children}
          </ClinicContext.Provider>
        )}
      </main>
    </div>
  );
}
