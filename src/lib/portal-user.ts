import type { Me } from "@/lib/auth/types";
import type { ShellUser } from "@/components/shell/portal-shell";
import type { PortalRole } from "@/lib/portal-role";

/**
 * Open when any linked clinic is open right now (`open_now`: live, an open day, not a holiday,
 * inside its hours). Without `open_now` the live flag is the next best; unknown (null) when the
 * ERP sent neither. It is worked out when the answer is made, so fetch `me` again to refresh it.
 */
export function clinicOpenOf(me: Pick<Me, "clinics">): boolean | null {
  const flags = me.clinics.map((c) =>
    typeof c.open_now === "boolean" ? c.open_now : c.is_live,
  );
  if (flags.length === 0 || flags.some((f) => typeof f !== "boolean")) {
    return null;
  }
  return flags.some(Boolean);
}

/** What the shell needs from the ERP session: name, roles (portals), capabilities and clinics. */
export function portalShellUser(me: Me, portals: PortalRole[]): ShellUser {
  return {
    name: me.user.full_name,
    role: portals[0],
    portals,
    capabilities: me.capabilities,
    clinics: me.clinics.map((c) => ({ name: c.name, city: c.city ?? "" })),
    clinicOpen: clinicOpenOf(me),
    // Anyone with the Admin / Support role works with the clinic context.
    clinicScope: portals.includes("admin")
      ? {
          clinics: me.clinics.map((c) => ({
            id: c.id,
            name: c.name,
            isLive: c.is_live !== false,
            ...(c.city ? { city: c.city } : {}),
          })),
        }
      : undefined,
  };
}
