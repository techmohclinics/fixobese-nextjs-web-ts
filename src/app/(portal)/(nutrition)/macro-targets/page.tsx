import RouteGate from "@/components/shell/route-gate";
import MacroTargetsScreen from "@/components/diet-tracking/macro-targets-screen";

// Macro targets (DIE-013 to DIE-017). `?patient=<id>` preselects a patient (Adjust plan on Diet tracking).
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ patient?: string }>;
}) {
  const { patient } = await searchParams;
  return (
    <RouteGate route="/macro-targets">
      <MacroTargetsScreen
        initialPatient={patient && patient.length <= 140 ? patient : null}
      />
    </RouteGate>
  );
}
