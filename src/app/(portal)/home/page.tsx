import { redirect } from "next/navigation";
import RouteGate from "@/components/shell/route-gate";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import { PORTAL_ROLE_LABEL_KEY, type PortalRole } from "@/lib/portal-role";

/** Where every sign-in lands. The Endocrinologist's start is My Patients; the others show a placeholder until their screens land. */
async function Start({ primary }: { primary: PortalRole }) {
  if (primary === "endocrinologist") redirect("/patients");
  const labels = await getUiLabels();
  return (
    <h1 className="text-2xl font-semibold">
      {getUiLabelValue(labels, PORTAL_ROLE_LABEL_KEY[primary])}
    </h1>
  );
}

export default function Page() {
  return (
    <RouteGate route="/home">
      {({ portals }) => <Start primary={portals[0]} />}
    </RouteGate>
  );
}
