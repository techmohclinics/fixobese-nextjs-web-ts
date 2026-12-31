"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import type { CustomFood } from "@/lib/patient/food-log";
import { formatFlagDay } from "@/lib/wellbeing/flags";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import { SkeletonCard } from "@/components/ui/skeleton-variants";

const dateOf = (iso: string) =>
  `${formatFlagDay(iso.slice(0, 10))} ${iso.slice(0, 4)}`;

/** Custom foods (ADM-132): what the patient typed because the food database lacked it. View only. */
export default function CustomFoodsCard({ patientId }: { patientId: string }) {
  const { getUiLabel: t } = useUiLabels();
  const [foods, setFoods] = useState<CustomFood[] | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    setFailed(false);
    try {
      const { data } = await apiRequest<{ foods: CustomFood[] }>(
        `/api/patients/${encodeURIComponent(patientId)}/custom-foods`,
      );
      setFoods(data.foods);
    } catch {
      setFailed(true);
    }
  }, [patientId]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);

  if (failed)
    return (
      <Card className="grid gap-2 p-4">
        <p className="text-sm text-destructive" role="alert">
          {t("ADMIN_CUSTOMFOODS_LOAD_ERROR")}
        </p>
        <div>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load()}
            variant="outline"
          />
        </div>
      </Card>
    );
  if (!foods) return <SkeletonCard lines={3} />;

  const heads = [
    "ADMIN_CUSTOMFOODS_NAME_COLUMN",
    "ADMIN_CUSTOMFOODS_PORTION_COLUMN",
    "ADMIN_CUSTOMFOODS_CAL_COLUMN",
    "ADMIN_CUSTOMFOODS_MACROS_COLUMN",
    "ADMIN_CUSTOMFOODS_ADDED_COLUMN",
    "ADMIN_CUSTOMFOODS_USED_COLUMN",
  ] as const;
  return (
    <Card className="grid gap-3 p-4">
      <h2 className="text-base font-semibold">
        {t("ADMIN_CUSTOMFOODS_TITLE")}
      </h2>
      {foods.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t("ADMIN_CUSTOMFOODS_EMPTY")}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground">
                {heads.map((h) => (
                  <th className="py-1 pr-3 font-medium" key={h} scope="col">
                    {t(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {foods.map((f) => (
                <tr className="border-t align-top" key={f.id}>
                  <td className="py-1.5 pr-3 break-words">
                    {f.name}{" "}
                    {f.flagged ? (
                      <Badge variant="warning">
                        {t("ADMIN_CUSTOMFOODS_FLAG_BADGE")}
                      </Badge>
                    ) : null}
                  </td>
                  <td className="py-1.5 pr-3">
                    {f.quantity} {f.measure}
                  </td>
                  <td className="py-1.5 pr-3">
                    {f.calories.toLocaleString("en-US")}
                  </td>
                  <td className="py-1.5 pr-3">
                    {t("ADMIN_CUSTOMFOODS_MACROS_VALUE", {
                      p: f.protein,
                      c: f.carbs,
                      f: f.fat,
                      fi: f.fibre,
                    })}
                  </td>
                  <td className="py-1.5 pr-3">{dateOf(f.addedOn)}</td>
                  <td className="py-1.5">{f.timesUsed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
