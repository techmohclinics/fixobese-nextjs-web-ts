import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import RouteGate from "@/components/shell/route-gate";
import PlanBuilder from "@/components/trainer/plan-builder";
import { can } from "@/lib/auth/session";

// Generic title: never the patient's name or ID.
export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return { title: getUiLabelValue(labels, "TRAINER_PLAN_BUILDER_TITLE_NEW") };
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ plan?: string }>;
}) {
  const { id } = await params;
  const { plan } = await searchParams;
  return (
    <RouteGate route="/patients/[id]/plan">
      {({ me }) => {
        // Building a plan needs `workout_plan.edit`; everyone else goes back to the patient.
        if (!can(me, "workout_plan.edit"))
          redirect(`/patients/${encodeURIComponent(id)}`);
        return (
          <PlanBuilder
            canAddExercise={can(me, "exercise.add")}
            canEnd={can(me, "workout_plan.end")}
            patientId={id}
            planId={plan ?? null}
            trainerName={me.user.full_name}
          />
        );
      }}
    </RouteGate>
  );
}
