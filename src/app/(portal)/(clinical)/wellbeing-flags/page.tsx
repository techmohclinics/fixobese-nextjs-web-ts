import RouteGate from "@/components/shell/route-gate";
import WellbeingFlagsList from "@/components/patient/wellbeing-flags-list";
import { can } from "@/lib/auth/session";

// Wellbeing flags (END-025, END-026). The ERP lists only the flags of patients this person
// may see; marking one actioned needs `wellbeing_flag.action` (the Endocrinologist).
export default function Page() {
  return (
    <RouteGate route="/wellbeing-flags">
      {({ me }) => (
        <WellbeingFlagsList
          canAction={can(me, "wellbeing_flag.action")}
          openTemplate="/patients/{id}"
        />
      )}
    </RouteGate>
  );
}
