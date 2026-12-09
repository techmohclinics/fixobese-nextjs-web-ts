import type { PortalRole } from "@/lib/portal-role";

/**
 * Map an ERP role (`id` from `me.roles`, for example "FX Dietitian") to a portal.
 * Only "FX Dietitian" is confirmed by the ERP docs; the other two follow the
 * same naming and must be confirmed with the ERP team.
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
