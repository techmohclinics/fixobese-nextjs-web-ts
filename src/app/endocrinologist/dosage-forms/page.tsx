import { DOSAGE_FORMS } from "@/components/masters/descriptors";
import MasterListScreen from "@/components/masters/master-list-screen";

export default function Page() {
  return <MasterListScreen descriptor={DOSAGE_FORMS} />;
}
