import { can } from "@/lib/auth/session";
import RouteGate from "@/components/shell/route-gate";
import DietPlanScreen from "@/components/diet-plans/diet-plan-screen";

// One patient's diet plan (DIE-019, DIE-020). The ERP checks the patient is in the dietitian's care.
export default async function Page({
  params,
}: {
  params: Promise<{ patient: string }>;
}) {
  const { patient } = await params;
  return (
    <RouteGate route="/diet-plans/[patient]">
      {({ me }) => (
        <DietPlanScreen
          canEdit={can(me, "diet_plan.edit")}
          canPublish={can(me, "diet_plan.publish")}
          patientId={decodeURIComponent(patient)}
        />
      )}
    </RouteGate>
  );
}
