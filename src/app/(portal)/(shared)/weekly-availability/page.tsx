import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import RouteGate from "@/components/shell/route-gate";
import TrainerAvailability from "@/components/trainer/trainer-availability";
import { can } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return { title: getUiLabelValue(labels, "TRAINER_AVAIL_TITLE") };
}

export default function Page() {
  return (
    <RouteGate route="/weekly-availability">
      {({ me }) => {
        if (!can(me, "trainer_availability.view_own")) redirect("/home");
        return <TrainerAvailability />;
      }}
    </RouteGate>
  );
}
