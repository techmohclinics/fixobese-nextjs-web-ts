import type { Metadata } from "next";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import TrainerWorkoutPage from "@/components/trainer/trainer-workout-page";
import PatientDetails from "@/components/patient/patient-details";
import { can } from "@/lib/auth/session";
import RouteGate from "@/components/shell/route-gate";
import { patientViewFor } from "@/lib/patient/view";

// Generic title: never the patient's name or ID (SHR-002 AC-11).
export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return { title: getUiLabelValue(labels, "PATIENT_DETAIL_PAGE_TITLE") };
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <RouteGate route="/patients/[id]">
      {({ me, portals }) => {
        // The Personal trainer has their own patient page (TRN-007 to 009).
        if (portals[0] === "personal_trainer")
          return (
            <TrainerWorkoutPage
              canEndPlan={can(me, "workout_plan.end")}
              canExtendPlan={can(me, "workout_plan.edit")}
              patientId={id}
            />
          );
        const view = patientViewFor(portals);
        return (
          <PatientDetails
            canEditDemographics={can(me, "patient.edit_demographics")}
            canBook={can(me, "appointment.book")}
            canSetActive={can(me, "patient.set_active")}
            canAssignTrainer={can(me, "trainer.assign")}
            canEndPlan={can(me, "workout_plan.end")}
            canExtendPlan={can(me, "workout_plan.edit")}
            canManageDocuments={can(me, "document.manage")}
            canUploadDocuments={can(me, "document.upload")}
            canPrescribe={
              portals.includes("endocrinologist") &&
              can(me, "prescription.issue")
            }
            canViewWellbeing={can(me, "wellbeing.view")}
            dietPlanCard={
              portals.includes("dietitian") && can(me, "diet_plan.edit")
            }
            canRecordMeasurement={can(me, "measurement.record")}
            canEditAssessment={can(me, "assessment.edit")}
            canRequestRetake={can(me, "assessment.request_retake")}
            canManageApp={can(me, "app_account.manage")}
            canRecordLabs={
              can(me, "assessment.edit") && can(me, "lab_value.record")
            }
            canRecordReading={can(me, "measurement.record_body_comp")}
            packageOnOverview={portals.includes("endocrinologist")}
            activitySections={portals.includes("endocrinologist")}
            listHref="/patients"
            patientId={id}
            tabs={[
              ...view.tabs.filter(
                (tab) =>
                  (tab !== "medicines" || can(me, "prescription.view")) &&
                  (tab !== "activity" || can(me, "workout_plan.view")),
              ),
              ...(can(me, "workout_plan.view") &&
              !view.tabs.includes("activity")
                ? (["activity"] as const)
                : []),
              // The Endocrinologist's Patient details has no Food log tab (FRD 4).
              ...(can(me, "food_log.view") &&
              !portals.includes("endocrinologist")
                ? (["foodlog"] as const)
                : []),
              ...(can(me, "document.view") && portals.includes("admin")
                ? (["records"] as const)
                : []),
            ]}
            viewOnly={view.viewOnly}
          />
        );
      }}
    </RouteGate>
  );
}
