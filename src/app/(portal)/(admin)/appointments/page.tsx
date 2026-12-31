import type { Metadata } from "next";
import AppointmentsList from "@/components/appointments/appointments-list";
import RouteGate from "@/components/shell/route-gate";
import { can } from "@/lib/auth/session";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";

export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return { title: getUiLabelValue(labels, "ADMIN_APPOINTMENTS_TITLE") };
}

// Appointments (ADM-051, ADM-052). `appointment.view` opens it; booking needs `appointment.book`.
export default function Page() {
  return (
    <RouteGate route="/appointments">
      {({ me }) => <AppointmentsList canBook={can(me, "appointment.book")} />}
    </RouteGate>
  );
}
