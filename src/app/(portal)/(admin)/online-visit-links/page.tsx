import type { Metadata } from "next";
import OnlineVisitLinks from "@/components/appointments/online-visit-links";
import RouteGate from "@/components/shell/route-gate";
import { can } from "@/lib/auth/session";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";

export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return { title: getUiLabelValue(labels, "ADMIN_VISITLINKS_TITLE") };
}

// Online visit links (ADM-072). `appointment.view` opens it; saving needs `appointment.book`.
export default function Page() {
  return (
    <RouteGate route="/online-visit-links">
      {({ me }) => <OnlineVisitLinks canEdit={can(me, "appointment.book")} />}
    </RouteGate>
  );
}
