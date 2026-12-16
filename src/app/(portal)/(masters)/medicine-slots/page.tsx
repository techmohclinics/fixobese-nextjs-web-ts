import RouteGate from "@/components/shell/route-gate";
import MedicineSlots from "@/components/masters/medicine-slots";

// Medicine slots (ADM-106), read only; `medicine_slots.view` opens it.
export default function Page() {
  return (
    <RouteGate route="/medicine-slots">
      <MedicineSlots />
    </RouteGate>
  );
}
