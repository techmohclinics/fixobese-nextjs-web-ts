import PatientList from "@/components/patient/patient-list";
import { requireSession } from "@/lib/auth/guard";

// Dietitian "My patients" (SHR-001): the server returns only patients with this dietitian in the care team.
export default async function Page() {
  const { me } = await requireSession("dietitian");
  return (
    <PatientList
      clinicLabel={me.clinics.map((c) => c.name).join(", ")}
      patientDetails={(id) => `/dietitian/patients/${encodeURIComponent(id)}`}
    />
  );
}
