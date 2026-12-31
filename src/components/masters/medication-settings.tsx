"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import type {
  FinishedFor,
  MedicationSettings,
} from "@/lib/masters/medication-settings";
import type { PlainUiLabelKey } from "@/types";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import Skeleton from "@/components/ui/skeleton";

const FINISHED_LABEL: Record<FinishedFor, PlainUiLabelKey> = {
  "3 months": "ADMIN_MEDSET_FINISHED_OPTION_3M",
  "6 months": "ADMIN_MEDSET_FINISHED_OPTION_6M",
  "12 months": "ADMIN_MEDSET_FINISHED_OPTION_12M",
  All: "ADMIN_MEDSET_FINISHED_OPTION_ALL",
};

/**
 * Medication settings (ADM-109): the four settings for all clinics, read only (they are
 * edited in the ERP). A failed load shows an error with Try again, never default values.
 */
export default function MedicationSettingsView() {
  const { getUiLabel: t } = useUiLabels();
  const [data, setData] = useState<MedicationSettings | null>(null);
  const [error, setError] = useState(false);
  const load = useCallback(async () => {
    setError(false);
    try {
      const { data: result } = await apiRequest<MedicationSettings>(
        "/api/masters/medication-settings",
      );
      setData(result);
    } catch {
      setData(null);
      setError(true);
    }
  }, []);
  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);

  const onOff = (on: boolean) => t(on ? "ADMIN_MEDSET_ON" : "ADMIN_MEDSET_OFF");
  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">{t("ADMIN_MEDSET_TITLE")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("ADMIN_MEDSET_ALL_CLINICS_NOTE")}
        </p>
      </header>
      {error ? (
        <Card className="grid gap-2 p-4" role="alert">
          <p className="text-sm">{t("ADMIN_MEDSET_LOAD_ERROR")}</p>
          <div>
            <LabelButton
              labelKey="COMMON_BUTTON_TRY_AGAIN"
              onClick={() => void load()}
              variant="outline"
            />
          </div>
        </Card>
      ) : !data ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <Card className="p-4">
          <dl className="grid gap-4 text-sm">
            <div className="grid gap-0.5">
              <dt className="font-medium">
                {t("ADMIN_MEDSET_NEXT_DOSE_LABEL")}
              </dt>
              <dd>{onOff(data.nextDoseCard)}</dd>
            </div>
            <div className="grid gap-0.5">
              <dt className="font-medium">
                {t("ADMIN_MEDSET_DOSE_NOTICE_LABEL")}
              </dt>
              <dd>{onOff(data.doseChangeNotice)}</dd>
              <dd className="text-muted-foreground">
                {t("ADMIN_MEDSET_DOSE_NOTICE_HELPER")}
              </dd>
            </div>
            <div className="grid gap-0.5">
              <dt className="font-medium">
                {t("ADMIN_MEDSET_ENDING_SOON_LABEL")}
              </dt>
              <dd>
                {data.endingSoonDays === 1
                  ? t("ADMIN_MEDSET_ENDING_SOON_VALUE_ONE")
                  : t("ADMIN_MEDSET_ENDING_SOON_VALUE", {
                      n: data.endingSoonDays,
                    })}
              </dd>
              <dd className="text-muted-foreground">
                {t("ADMIN_MEDSET_ENDING_SOON_HELPER")}
              </dd>
            </div>
            <div className="grid gap-0.5">
              <dt className="font-medium">
                {t("ADMIN_MEDSET_FINISHED_FOR_LABEL")}
              </dt>
              <dd>{t(FINISHED_LABEL[data.showFinishedFor])}</dd>
              <dd className="text-muted-foreground">
                {t("ADMIN_MEDSET_FINISHED_HELPER")}
              </dd>
            </div>
          </dl>
        </Card>
      )}
    </div>
  );
}
