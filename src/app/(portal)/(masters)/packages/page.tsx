import RouteGate from "@/components/shell/route-gate";
import PackagesMaster from "@/components/masters/packages-master";

export default function Page() {
  return (
    <RouteGate route="/packages">
      <PackagesMaster />
    </RouteGate>
  );
}
