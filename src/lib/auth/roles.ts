import type { PortalRole } from "@/lib/portal-role";

/**
 * Map an ERP role (`id` from `me.roles`, for example "FX Dietitian") to a portal.
 * Confirmed by the ERP guide (2026-12-14): `FX Dietitian`, `FX Endocrinologist`,
 * `FX Gym Trainer`. `FX Clinic Admin` ("Admin / Support"), `FX Business Admin`
 * ("Super-admin") and `FX Counsellor` have no portal here yet (see PENDING.md).
 * `FX Personal Trainer` is kept only as a harmless alias.
 */
const ROLE_BY_ID: Record<string, PortalRole> = {
  "fx dietitian": "dietitian",
  "fx endocrinologist": "endocrinologist",
  "fx personal trainer": "personal_trainer",
  "fx gym trainer": "personal_trainer",
};

export function portalRoleOf(roleId: string): PortalRole | undefined {
  return ROLE_BY_ID[roleId.trim().toLowerCase()];
}

/** Portals this user may open, from their roles. Unknown roles give none (fail closed). */
export function portalRolesOf(roleIds: string[]): PortalRole[] {
  return [
    ...new Set(roleIds.map(portalRoleOf).filter((r): r is PortalRole => !!r)),
  ];
}

/** Where each portal lands after sign-in (provisional until OD-new-A fixes the URLs). */
export const PORTAL_HOME: Record<PortalRole, string> = {
  dietitian: "/dietitian",
  endocrinologist: "/endocrinologist",
  personal_trainer: "/trainer",
};
