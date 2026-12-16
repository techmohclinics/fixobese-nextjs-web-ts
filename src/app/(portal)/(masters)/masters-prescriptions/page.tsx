import RouteGate from "@/components/shell/route-gate";
import PrescriptionsMasters from "@/components/masters/prescriptions-masters";

// Masters - Prescriptions (ADM-105): `masters.medications` opens it; the nav item is in the Clinic group.
export default function Page() {
  return (
    <RouteGate route="/masters-prescriptions">
      <PrescriptionsMasters />
    </RouteGate>
  );
}
