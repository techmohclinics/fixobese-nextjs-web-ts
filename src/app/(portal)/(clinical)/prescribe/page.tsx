import PrescribeScreen from "@/components/prescribe/prescribe-screen";
import RouteGate from "@/components/shell/route-gate";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ patient?: string }>;
}) {
  const { patient } = await searchParams;
  return (
    <RouteGate route="/prescribe">
      <PrescribeScreen
        detailsBase="/patients"
        patientId={patient?.trim() ? patient.trim() : null}
      />
    </RouteGate>
  );
}
