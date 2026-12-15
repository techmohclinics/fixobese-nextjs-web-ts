import type { Metadata } from "next";
import AssessmentRecordScreen from "@/components/patient/assessment-record-screen";
import RouteGate from "@/components/shell/route-gate";
import { can } from "@/lib/auth/session";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";

// Generic title: never the patient's name or ID.
export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return { title: getUiLabelValue(labels, "ADMIN_OASIS_RECORD_PAGE_TITLE") };
}

// Assessment record (ADM-020). Owned by the Patients menu item. Anyone who may open the
// patient and holds `assessment.view` can read it; editing needs `assessment.edit`, which
// the ERP checks again on every save.
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <RouteGate route="/onboarding/[id]">
      {({ me }) => (
        <AssessmentRecordScreen
          canEdit={can(me, "assessment.edit")}
          canEditSex={can(me, "patient.edit_demographics")}
          canRecordLabs={can(me, "lab_value.record")}
          canViewAnswers={can(me, "assessment.view")}
          patientId={id}
        />
      )}
    </RouteGate>
  );
}
