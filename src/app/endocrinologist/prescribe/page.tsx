import PrescribeScreen from "@/components/prescribe/prescribe-screen";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ patient?: string }>;
}) {
  const { patient } = await searchParams;
  return (
    <PrescribeScreen
      detailsBase="/endocrinologist/patients"
      patientId={patient?.trim() ? patient.trim() : null}
    />
  );
}
