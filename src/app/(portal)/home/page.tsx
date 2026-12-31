import { redirect } from "next/navigation";
import AdminToday from "@/components/home/admin-today";
import DietTrackingHome from "@/components/diet-tracking/diet-tracking-home";
import TrainerToday from "@/components/trainer/trainer-today";
import RouteGate from "@/components/shell/route-gate";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import { can } from "@/lib/auth/session";
import { PORTAL_ROLE_LABEL_KEY, type PortalRole } from "@/lib/portal-role";

/** Where every sign-in lands. The Endocrinologist's start is My Patients; the others show a placeholder until their screens land. */
async function Start({
  primary,
  me,
}: {
  primary: PortalRole;
  me: Parameters<typeof can>[0];
}) {
  if (primary === "endocrinologist") redirect("/patients");
  if (primary === "dietitian") return <DietTrackingHome />;
  if (primary === "personal_trainer") return <TrainerToday />;
  if (primary === "admin")
    return (
      <AdminToday
        canBook={can(me, "appointment.book")}
        canCreate={can(me, "patient.create")}
        canCallbacks={can(me, "callback.work")}
        canFlags={can(me, "wellbeing.view")}
        canView={can(me, "appointment.view")}
      />
    );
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
      {({ me, portals }) => <Start me={me} primary={portals[0]} />}
    </RouteGate>
  );
}
