import type { PortalRole } from "@/lib/portal-role";

/**
 * Map an ERP role (`id` from `me.roles`, for example "FX Dietitian") to a portal.
 * Confirmed by the ERP guide (2026-12-14): `FX Dietitian`, `FX Endocrinologist`,
 * `FX Gym Trainer`. `FX Clinic Admin` ("Admin / Support") and `FX Counsellor` use the admin
 * (front-desk) portal. `FX Business Admin` ("Super-admin") has NO portal here: the
 * Super-admin works in the ERP's own portal (decision 2026-12-15), so that role alone
 * gives no access.
 * `FX Personal Trainer` is kept only as a harmless alias.
 */
const ROLE_BY_ID: Record<string, PortalRole> = {
  "fx dietitian": "dietitian",
  "fx endocrinologist": "endocrinologist",
  "fx personal trainer": "personal_trainer",
  "fx gym trainer": "personal_trainer",
  "fx clinic admin": "admin",
  "fx counsellor": "admin",
};

/** Which portal opens first when a person holds several (confirmed: Endocrinologist who is also an admin). */
const PRIORITY: PortalRole[] = [
  "endocrinologist",
  "admin",
  "dietitian",
  "personal_trainer",
];

export function portalRoleOf(roleId: string): PortalRole | undefined {
  return ROLE_BY_ID[roleId.trim().toLowerCase()];
}

/**
 * Portals this user may open, most specific first. A person may hold several roles
 * (for example Endocrinologist and Clinic Admin): they get every portal they hold, the
 * first is the primary one (theme, landing) and the menu shows the items of all of them.
 * Unknown roles give none (fail closed).
 */
export function portalRolesOf(roleIds: string[]): PortalRole[] {
  const found = new Set(
    roleIds.map(portalRoleOf).filter((r): r is PortalRole => !!r),
  );
  return PRIORITY.filter((r) => found.has(r));
}

/**
 * Where every portal lands after sign-in. There is no per-role URL prefix: one set of
 * routes, and access is decided by the roles and capabilities in the ERP session.
 */
export const PORTAL_HOME: Record<PortalRole, string> = {
  dietitian: "/home",
  endocrinologist: "/home",
  personal_trainer: "/home",
  admin: "/home",
};
