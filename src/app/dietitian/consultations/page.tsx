import ConsultationsList from "@/components/patient/consultations-list";

export default function Page() {
  return (
    <ConsultationsList
      openTemplate="/dietitian/macro-targets?patient={id}"
      role="dietitian"
    />
  );
}
