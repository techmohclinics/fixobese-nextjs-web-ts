import RouteGate from "@/components/shell/route-gate";
import ActivitySettingsScreen from "@/components/masters/activity-settings";
import { can } from "@/lib/auth/session";

// Activity settings (ADM-096): viewing needs `settings.activity_view`, saving `settings.activity`.
export default function Page() {
  return (
    <RouteGate route="/activity-settings">
      {({ me }) => (
        <ActivitySettingsScreen canEdit={can(me, "settings.activity")} />
      )}
    </RouteGate>
  );
}
