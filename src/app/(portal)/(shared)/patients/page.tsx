import TrainerPatients from "@/components/trainer/trainer-patients";
import PatientList from "@/components/patient/patient-list";
import RouteGate from "@/components/shell/route-gate";
import { can } from "@/lib/auth/session";

// My patients (SHR-001) for every role that has the list: the server returns only the
// patients this person may see (care team, assigned or clinic scope).
export default function Page() {
  return (
    <RouteGate route="/patients">
      {({ me, portals }) =>
        portals[0] === "personal_trainer" ? (
          <TrainerPatients />
        ) : (
          <PatientList
            addHref={can(me, "patient.create") ? "/patients/new" : undefined}
            clinicLabel={me.clinics.map((c) => c.name).join(" / ")}
            detailsBase="/patients"
            // The Endocrinologist's list has the six FRD columns; the Activity plan column is for
            // staff whose portal is not the Endocrinologist's.
            showActivityPlan={
              can(me, "workout_plan.view") && portals[0] !== "endocrinologist"
            }
            // The clinic finishes onboarding steps 6-7 in the assessment record (ADM-020).
            pendingBase={portals.includes("admin") ? "/onboarding" : undefined}
          />
        )
      }
    </RouteGate>
  );
}
