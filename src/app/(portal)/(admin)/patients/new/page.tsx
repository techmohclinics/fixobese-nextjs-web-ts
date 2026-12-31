import NewPatientScreen from "@/components/patient/new-patient-screen";
import RouteGate from "@/components/shell/route-gate";
import { RouteForbidden } from "@/components/shell/route-states";
import { can } from "@/lib/auth/session";

// Add patient (ADM-011). The route is owned by the Patients menu item; adding a patient
// also needs `patient.create`, checked here and again by the server on every call.
export default function Page() {
  return (
    <RouteGate route="/patients/new">
      {({ me }) =>
        can(me, "patient.create") ? <NewPatientScreen /> : <RouteForbidden />
      }
    </RouteGate>
  );
}
