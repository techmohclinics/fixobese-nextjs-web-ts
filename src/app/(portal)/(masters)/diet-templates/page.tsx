import RouteGate from "@/components/shell/route-gate";
import DietTemplatesMaster from "@/components/masters/diet-templates-master";

// Diet templates (ADM-135): starting macro targets, shared with the Dietitian portal.
export default function Page() {
  return (
    <RouteGate route="/diet-templates">
      <DietTemplatesMaster />
    </RouteGate>
  );
}
