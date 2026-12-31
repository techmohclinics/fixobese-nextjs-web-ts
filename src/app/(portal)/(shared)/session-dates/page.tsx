import type { Metadata } from "next";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import RouteGate from "@/components/shell/route-gate";
import SessionDatesPlaceholder from "@/components/trainer/session-dates-placeholder";

export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return { title: getUiLabelValue(labels, "TRAINER_SESSION_DATES_TITLE") };
}

// Session dates (case E2) are not built in the ERP yet (decision 0119): the route stays in the menu and says so.
export default function Page() {
  return (
    <RouteGate route="/session-dates">
      <SessionDatesPlaceholder />
    </RouteGate>
  );
}
