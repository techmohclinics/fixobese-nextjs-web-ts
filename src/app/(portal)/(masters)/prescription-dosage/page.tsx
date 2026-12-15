import RouteGate from "@/components/shell/route-gate";
import DosagesMaster from "@/components/masters/dosages-master";

export default function Page() {
  return (
    <RouteGate route="/prescription-dosage">
      <DosagesMaster />
    </RouteGate>
  );
}
