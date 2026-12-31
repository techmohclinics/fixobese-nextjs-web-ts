import RouteGate from "@/components/shell/route-gate";
import MedicationsMaster from "@/components/masters/medications-master";

export default function Page() {
  return (
    <RouteGate route="/medications">
      <MedicationsMaster />
    </RouteGate>
  );
}
