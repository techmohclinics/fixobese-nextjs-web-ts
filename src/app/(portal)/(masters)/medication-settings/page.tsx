import RouteGate from "@/components/shell/route-gate";
import MedicationSettingsView from "@/components/masters/medication-settings";

// Medication settings (ADM-109), read only; `medication_settings.view` opens it.
export default function Page() {
  return (
    <RouteGate route="/medication-settings">
      <MedicationSettingsView />
    </RouteGate>
  );
}
