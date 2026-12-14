import type { Metadata } from "next";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import PatientDetails from "@/components/patient/patient-details";

// Generic title: never the patient's name or ID (SHR-002 AC-11).
export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return { title: getUiLabelValue(labels, "PATIENT_DETAIL_PAGE_TITLE") };
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <PatientDetails
      viewOnly
      listHref="/dietitian/patients"
      patientId={id}
      tabs={["overview", "medicines"]}
    />
  );
}
