import ConsultationsList from "@/components/patient/consultations-list";

export default function Page() {
  return (
    <ConsultationsList
      openTemplate="/endocrinologist/patients/{id}"
      role="endocrinologist"
    />
  );
}
