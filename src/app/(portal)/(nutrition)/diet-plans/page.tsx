import RouteGate from "@/components/shell/route-gate";
import DietPlansList from "@/components/diet-plans/diet-plans-list";

// Diet plans (DIE-018): the dietitian's consult patients and where each plan stands.
export default function Page() {
  return (
    <RouteGate route="/diet-plans">
      <DietPlansList />
    </RouteGate>
  );
}
