import RouteGate from "@/components/shell/route-gate";
import DurationMasterScreen from "@/components/masters/duration-master-screen";

export default function Page() {
  return (
    <RouteGate route="/prescription-duration">
      <DurationMasterScreen />
    </RouteGate>
  );
}
