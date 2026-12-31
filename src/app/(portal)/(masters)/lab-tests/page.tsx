import RouteGate from "@/components/shell/route-gate";
import LabTestsMaster from "@/components/masters/lab-tests-master";

export default function Page() {
  return (
    <RouteGate route="/lab-tests">
      <LabTestsMaster />
    </RouteGate>
  );
}
