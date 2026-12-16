import type { Metadata } from "next";
import TrainerRequests from "@/components/callbacks/trainer-requests";
import RouteGate from "@/components/shell/route-gate";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";

export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return { title: getUiLabelValue(labels, "ADMIN_TRAINER_REQUESTS_TITLE") };
}

// Personal trainer session requests (ADM-088, ADM-089); `session_request.work` opens it.
export default function Page() {
  return (
    <RouteGate route="/gym-trainer-requests">
      {() => <TrainerRequests />}
    </RouteGate>
  );
}
