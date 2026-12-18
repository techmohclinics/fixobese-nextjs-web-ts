import type { Me } from "@/lib/auth/types";
import type { ShellUser } from "@/components/shell/portal-shell";
import type { PortalRole } from "@/lib/portal-role";

/** What the shell needs from the ERP session: name, roles (portals), capabilities and clinics. */
export function portalShellUser(me: Me, portals: PortalRole[]): ShellUser {
  return {
    name: me.user.full_name,
    role: portals[0],
    portals,
    capabilities: me.capabilities,
    clinics: me.clinics.map((c) => ({ name: c.name, city: "" })),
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
