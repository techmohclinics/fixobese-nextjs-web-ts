"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import type { MedicineSlot } from "@/lib/masters/medicine-slots";
import ListScreen, { type ListColumn } from "@/components/ui/list-screen";

const COLUMNS: ListColumn<MedicineSlot>[] = [
  { id: "slot", header: "ADMIN_SLOTS_SLOT_COLUMN", cell: (r) => r.name },
  { id: "from", header: "ADMIN_SLOTS_FROM_COLUMN", cell: (r) => r.from },
  { id: "to", header: "ADMIN_SLOTS_TO_COLUMN", cell: (r) => r.to },
  { id: "meal", header: "ADMIN_SLOTS_MEAL_COLUMN", cell: (r) => r.meal },
  {
    id: "order",
    header: "ADMIN_SLOTS_ORDER_COLUMN",
    cell: (r) => r.order,
    sortValue: (r) => r.order,
  },
];

/** Medicine slots (ADM-106): read only, ordered by Order; nothing is shown from code defaults. */
export default function MedicineSlots() {
  const { getUiLabel: t } = useUiLabels();
  const [rows, setRows] = useState<MedicineSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const load = useCallback(async () => {
    try {
      const { data } = await apiRequest<{ rows: MedicineSlot[] }>(
        "/api/masters/medicine-slots",
      );
      setRows(data.rows);
      setError(null);
    } catch (failure) {
      setError(failure);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);
  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">{t("ADMIN_SLOTS_TITLE")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("ADMIN_SLOTS_SUBTITLE")}
        </p>
      </header>
      <ListScreen
        columns={COLUMNS}
        defaultSort={{ id: "order", dir: "asc" }}
        emptyKey="ADMIN_SLOTS_EMPTY"
        error={error}
        getId={(r) => r.id}
        getName={(r) => r.name}
        getRowId={(r) => r.id}
        hideSearch
        loading={loading}
        onRetry={() => {
          setLoading(true);
          void load();
        }}
        rows={rows}
      />
    </div>
  );
}
