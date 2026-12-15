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
 * Portals this user may open, most specific first. An Endocrinologist who also
 * holds an admin role uses the Endocrinologist portal (the admin menu items come
 * from their capabilities), so `admin` is dropped in that case.
 * Unknown roles give none (fail closed).
 */
export function portalRolesOf(roleIds: string[]): PortalRole[] {
  const found = new Set(
    roleIds.map(portalRoleOf).filter((r): r is PortalRole => !!r),
  );
  if (found.has("endocrinologist")) found.delete("admin");
  return PRIORITY.filter((r) => found.has(r));
}

/** Where each portal lands after sign-in (provisional until OD-new-A fixes the URLs). */
export const PORTAL_HOME: Record<PortalRole, string> = {
  dietitian: "/dietitian",
  endocrinologist: "/endocrinologist",
  personal_trainer: "/trainer",
  admin: "/admin",
};
