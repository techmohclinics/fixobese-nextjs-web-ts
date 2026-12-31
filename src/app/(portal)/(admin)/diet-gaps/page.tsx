import type { Metadata } from "next";
import DietTrackingHome from "@/components/diet-tracking/diet-tracking-home";
import RouteGate from "@/components/shell/route-gate";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";

export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return { title: getUiLabelValue(labels, "DIET_GAPS_TITLE") };
}

// Diet gaps · monthly (decision 0134): the patients without a dietitian consult, for the Counsellor.
// `diet_gaps.view` opens it; the ERP applies the clinic scope.
export default function Page() {
  return (
    <RouteGate route="/diet-gaps">{() => <DietTrackingHome gaps />}</RouteGate>
  );
}
