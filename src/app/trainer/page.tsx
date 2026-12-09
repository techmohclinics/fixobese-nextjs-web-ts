import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import { PORTAL_ROLE_LABEL_KEY } from "@/lib/portal-role";

// Placeholder home until the portal's own screens land (epics E onward).
export default async function Home() {
  const labels = await getUiLabels();
  return (
    <h1 className="text-2xl font-semibold">
      {getUiLabelValue(labels, PORTAL_ROLE_LABEL_KEY.personal_trainer)}
    </h1>
  );
}
