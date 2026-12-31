import type { Metadata } from "next";
import CounsellingSessions from "@/components/callbacks/counselling-sessions";
import { can } from "@/lib/auth/session";
import RouteGate from "@/components/shell/route-gate";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";

export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return { title: getUiLabelValue(labels, "ADMIN_CALLBACKS_TITLE") };
}

// Counselling sessions (ADM-066 to ADM-068). `callback.work` opens it and allows every action on it.
export default function Page() {
  return (
    <RouteGate route="/counselling-sessions">
      {({ me }) => (
        <CounsellingSessions canBook={can(me, "appointment.book")} />
      )}
    </RouteGate>
  );
}
