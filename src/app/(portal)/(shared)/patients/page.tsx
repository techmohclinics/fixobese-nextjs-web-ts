import PatientList from "@/components/patient/patient-list";
import RouteGate from "@/components/shell/route-gate";

// My patients (SHR-001) for every role that has the list: the server returns only the
// patients this person may see (care team, assigned or clinic scope).
export default function Page() {
  return (
    <RouteGate route="/patients">
      {({ me }) => (
        <PatientList
          clinicLabel={me.clinics.map((c) => c.name).join(", ")}
          detailsBase="/patients"
        />
      )}
    </RouteGate>
  );
}
