import RouteGate from "@/components/shell/route-gate";
import { DOSAGE_FORMS } from "@/components/masters/descriptors";
import MasterListScreen from "@/components/masters/master-list-screen";

export default function Page() {
  return (
    <RouteGate route="/dosage-forms">
      <MasterListScreen descriptor={DOSAGE_FORMS} />
    </RouteGate>
  );
}
