import ConsultationsList from "@/components/patient/consultations-list";
import RouteGate from "@/components/shell/route-gate";

// The Endocrinologist and the Dietitian share the list; each opens the patient their own way.
export default function Page() {
  return (
    <RouteGate route="/consultations">
      {({ portals }) =>
        portals.includes("endocrinologist") ? (
          <ConsultationsList
            openTemplate="/patients/{id}"
            role="endocrinologist"
          />
        ) : (
          <ConsultationsList
            openTemplate="/macro-targets?patient={id}"
            role="dietitian"
          />
        )
      }
    </RouteGate>
  );
}
