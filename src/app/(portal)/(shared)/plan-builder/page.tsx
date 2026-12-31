import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import RouteGate from "@/components/shell/route-gate";
import PlanBuilderPicker from "@/components/trainer/plan-builder-picker";
import { can } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return { title: getUiLabelValue(labels, "TRAINER_PLAN_BUILDER_PAGE_TITLE") };
}

export default function Page() {
  return (
    <RouteGate route="/plan-builder">
      {({ me }) => {
        if (!can(me, "workout_plan.edit")) redirect("/home");
        return <PlanBuilderPicker />;
      }}
    </RouteGate>
  );
}
