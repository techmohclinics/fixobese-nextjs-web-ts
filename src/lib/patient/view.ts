import type { PortalRole } from "@/lib/portal-role";
import type { DetailsTab } from "@/components/patient/patient-details";

/**
 * How Patient details looks for a person: the tabs, and whether it is view only. The
 * Endocrinologist sees Overview, Activity and Medicines (FRD 4: no Profile & settings tab; the Package
 * card sits on Overview) and prescribes from the header; every
 * other role sees Overview and Medicines, view only, until its own tabs are built. A person
 * with several roles gets the first of these that applies.
 */
export function patientViewFor(portals: readonly PortalRole[]): {
  tabs: DetailsTab[];
  viewOnly: boolean;
} {
  if (portals.includes("endocrinologist"))
    return {
      tabs: ["overview", "activity", "medicines"],
      viewOnly: false,
    };
  return { tabs: ["overview", "profile", "medicines"], viewOnly: true };
}
