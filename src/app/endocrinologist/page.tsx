import PatientList from "@/components/patient/patient-list";
import { requireSession } from "@/lib/auth/guard";

// Endocrinologist home = My Patients (SHR-001).
export default async function Home() {
  const { me } = await requireSession("endocrinologist");
  return (
    <PatientList
      clinicLabel={me.clinics.map((c) => c.name).join(", ")}
      patientDetails={(id) =>
        `/endocrinologist/patients/${encodeURIComponent(id)}`
      }
    />
  );
}
