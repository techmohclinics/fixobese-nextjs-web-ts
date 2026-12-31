"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import useUiLabels from "@/hooks/use-ui-label";
import { DOSAGE_FORMS } from "@/components/masters/descriptors";
import DosagesMaster from "@/components/masters/dosages-master";
import DurationMasterScreen from "@/components/masters/duration-master-screen";
import MasterListScreen from "@/components/masters/master-list-screen";
import MedicationsMaster from "@/components/masters/medications-master";
import Tabs from "@/components/ui/tabs";

const TABS = ["medications", "dosage-forms", "dosage", "duration"] as const;
type Tab = (typeof TABS)[number];

/**
 * Masters - Prescriptions (ADM-105): the prescription masters on one page, one tab each,
 * reusing the screens the Endocrinologist uses (one shared data source). The tab is in the
 * URL (`?tab=`); the first tab is the default. The Medicine slots tab arrives with ADM-106.
 */
export default function PrescriptionsMasters() {
  const { getUiLabel: t } = useUiLabels();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const asked = search.get("tab");
  const active: Tab = TABS.find((x) => x === asked) ?? TABS[0];
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold">{t("ADMIN_MASTERS_RX_TITLE")}</h1>
      <Tabs
        ariaLabel={t("ADMIN_MASTERS_RX_TABS_ARIA")}
        onValueChange={(value) => {
          const next = new URLSearchParams(search.toString());
          if (value === TABS[0]) next.delete("tab");
          else next.set("tab", value);
          const qs = next.toString();
          router.replace(qs ? `${pathname}?${qs}` : pathname, {
            scroll: false,
          });
        }}
        tabs={[
          {
            value: "medications",
            label: t("ADMIN_MASTERS_RX_TAB_MEDICATIONS"),
            content: <MedicationsMaster />,
          },
          {
            value: "dosage-forms",
            label: t("ADMIN_MASTERS_RX_TAB_DOSAGE_FORMS"),
            content: <MasterListScreen descriptor={DOSAGE_FORMS} />,
          },
          {
            value: "dosage",
            label: t("ADMIN_MASTERS_RX_TAB_DOSAGE"),
            content: <DosagesMaster />,
          },
          {
            value: "duration",
            label: t("ADMIN_MASTERS_RX_TAB_DURATION"),
            content: <DurationMasterScreen />,
          },
        ]}
        value={active}
      />
    </div>
  );
}
