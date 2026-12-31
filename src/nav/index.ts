import {
  filterByCapability,
  findActiveItem,
  type NavItem,
} from "@/lib/portal-nav";
import { PORTAL_ROLES, type PortalRole } from "@/lib/portal-role";
import { adminNav } from "@/nav/admin";
import { dietitianNav } from "@/nav/dietitian";
import { endocrinologistNav } from "@/nav/endocrinologist";
import { personalTrainerNav } from "@/nav/personal-trainer";

const NAVIGATION: Record<PortalRole, NavItem[]> = {
  dietitian: dietitianNav,
  endocrinologist: endocrinologistNav,
  personal_trainer: personalTrainerNav,
  admin: adminNav,
};

/**
 * The menu for the portals a person holds (first = primary). A person with several
 * roles, for example an Endocrinologist who is also front desk staff, sees one menu: the primary
 * portal's items, then the others' items that are not already there (same URL), without
 * their landing item. Items that declare a capability are drawn only when `capabilities`
 * (from `me`) holds one; other portals' items are never drawn for a person who lacks the
 * portal.
 */
export function getNavigation(
  portals: PortalRole | readonly PortalRole[],
  capabilities?: readonly string[],
) {
  const held = typeof portals === "string" ? [portals] : portals;
  const seen = new Set<string>();
  const items: NavItem[] = [];
  held.forEach((portal, index) => {
    for (const item of NAVIGATION[portal]) {
      if ((index > 0 && item.home) || seen.has(item.href)) continue;
      seen.add(item.href);
      items.push(item);
    }
  });
  return filterByCapability(items, capabilities);
}

/** The full table for a role, before capability filtering. */
export function getAllNavigation(role: PortalRole) {
  return NAVIGATION[role];
}

/**
 * May this person open a route? `exists`: some portal's menu owns the URL; `allowed`: one
 * of the person's portals owns it and they hold its capability. A URL no menu owns is not
 * found. `/home` is open to anyone with a portal (it lands on the portal's own start).
 * Hiding a menu item is not authorization; the server checks again on every call.
 */
export function routeAccessFor(
  pathname: string,
  portals: readonly PortalRole[],
  capabilities: readonly string[] = [],
) {
  if (pathname === "/home")
    return { exists: true, allowed: portals.length > 0 };
  let exists = false;
  for (const role of PORTAL_ROLES) {
    const item = findActiveItem(NAVIGATION[role], pathname);
    if (!item) continue;
    exists = true;
    if (
      portals.includes(role) &&
      filterByCapability([item], capabilities).length
    )
      return { exists, allowed: true };
  }
  return { exists, allowed: false };
}
