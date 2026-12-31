import type { Metadata } from "next";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import RouteGate from "@/components/shell/route-gate";
import TrainerMarking from "@/components/trainer/trainer-marking";
import { can } from "@/lib/auth/session";
import { redirect } from "next/navigation";

// Generic title: never the patient's name or ID.
export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return { title: getUiLabelValue(labels, "TRAINER_MARK_TITLE") };
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { id } = await params;
  const { date } = await searchParams;
  return (
    <RouteGate route="/patients/[id]/mark">
      {({ me }) => {
        // Marking is the Personal trainer's job (`exercise.mark_done`); everyone else is sent to the patient.
        if (!can(me, "exercise.mark_done"))
          redirect(`/patients/${encodeURIComponent(id)}`);
        return <TrainerMarking date={date ?? null} patientId={id} />;
      }}
    </RouteGate>
  );
}
