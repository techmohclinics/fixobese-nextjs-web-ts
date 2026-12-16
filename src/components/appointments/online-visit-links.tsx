"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { formatWhen, type ApptRow } from "@/lib/appointments";
import { cn } from "@/lib/utils";
import MeetingLinkDialog, {
  type LinkMode,
} from "@/components/appointments/meeting-link-dialog";
import { useClinicContext } from "@/components/shell/clinic-context";
import LabelButton from "@/components/ui/label-button";
import ListScreen, { type ListColumn } from "@/components/ui/list-screen";

type Data = { needed: ApptRow[]; added: ApptRow[]; truncated: boolean };
const PROVIDER_NAME = {
  google_meet: "Google Meet",
  zoom: "Zoom",
  other: "Online",
};

/**
 * Online visit links (ADM-072): the open online visits without a link (Needed) and with one
 * (Added). Staff paste the Google Meet or Zoom link; the patient is told by the server.
 */
export default function OnlineVisitLinks({ canEdit }: { canEdit: boolean }) {
  const { getUiLabel: t } = useUiLabels();
  const { clinicId } = useClinicContext();
  const [tab, setTab] = useState<"needed" | "added">("needed");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [edit, setEdit] = useState<{ row: ApptRow; mode: LinkMode } | null>(
    null,
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: result } = await apiRequest<Data>(
        "/api/appointments/online-links",
        { params: { clinic: clinicId ?? undefined } },
      );
      setData(result);
    } catch (failure) {
      setError(failure);
    } finally {
      setLoading(false);
    }
  }, [clinicId]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);

  const columns: ListColumn<ApptRow>[] = [
    {
      id: "patient",
      header: "ADMIN_VISITLINKS_COLUMN_PATIENT",
      cell: (r) => (
        <span className="grid">
          <span className="font-medium">
            {r.patient.name ?? t("ADMIN_APPOINTMENTS_NEW_PATIENT_BADGE")}
          </span>
          <span className="text-xs text-muted-foreground">{r.patient.id}</span>
        </span>
      ),
    },
    {
      id: "practitioner",
      header: "ADMIN_VISITLINKS_COLUMN_PRACTITIONER",
      cell: (r) => r.practitionerName,
    },
    {
      id: "when",
      header: "ADMIN_VISITLINKS_COLUMN_DATE_TIME",
      sortValue: (r) => r.startsAt,
      cell: (r) => formatWhen(r.startsAt),
    },
    {
      id: "link",
      header: "ADMIN_VISITLINKS_COLUMN_LINK",
      cell: (r) =>
        r.provider
          ? t("ADMIN_APPOINTMENTS_LINK_SENT_CHIP", {
              provider: PROVIDER_NAME[r.provider],
            })
          : t("ADMIN_APPOINTMENTS_LINK_PENDING_CHIP"),
    },
    ...(canEdit
      ? [
          {
            id: "actions",
            header: "ADMIN_VISITLINKS_COLUMN_ACTIONS" as const,
            cell: (r: ApptRow) => (
              <span className="flex flex-wrap gap-2">
                <LabelButton
                  aria-label={`${t(r.provider ? "ADMIN_VISITLINKS_UPDATE_BUTTON" : "ADMIN_VISITLINKS_ADD_BUTTON")} ${r.patient.name ?? r.id}`}
                  labelKey={
                    r.provider
                      ? "ADMIN_VISITLINKS_UPDATE_BUTTON"
                      : "ADMIN_VISITLINKS_ADD_BUTTON"
                  }
                  onClick={() => setEdit({ row: r, mode: "save" })}
                  type="button"
                  variant="outline"
                />
                {r.provider ? (
                  <LabelButton
                    aria-label={`${t("ADMIN_VISITLINKS_REMOVE_BUTTON")} ${r.patient.name ?? r.id}`}
                    labelKey="ADMIN_VISITLINKS_REMOVE_BUTTON"
                    onClick={() => setEdit({ row: r, mode: "remove" })}
                    type="button"
                    variant="outline"
                  />
                ) : null}
              </span>
            ),
          },
        ]
      : []),
  ];

  const rows = (tab === "needed" ? data?.needed : data?.added) ?? [];
  const tabs = [
    ["needed", "ADMIN_VISITLINKS_TAB_NEEDED", data?.needed.length],
    ["added", "ADMIN_VISITLINKS_TAB_ADDED", data?.added.length],
  ] as const;
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold">{t("ADMIN_VISITLINKS_TITLE")}</h1>
      <div
        aria-label={t("ADMIN_VISITLINKS_TABS_ARIA")}
        className="flex gap-1 border-b"
        role="tablist"
      >
        {tabs.map(([id, label, count]) => (
          <button
            aria-selected={tab === id}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              tab === id
                ? "border-primary font-medium"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
            key={id}
            onClick={() => setTab(id)}
            role="tab"
            type="button"
          >
            {t(label)}
            {count === undefined ? "" : ` (${count})`}
          </button>
        ))}
      </div>
      {data?.truncated ? (
        <p className="text-sm text-muted-foreground" role="status">
          {t("ADMIN_VISITLINKS_TRUNCATED")}
        </p>
      ) : null}
      <div role="tabpanel">
        <ListScreen
          columns={columns}
          defaultSort={{ id: "when", dir: "asc" }}
          emptyKey={
            tab === "needed"
              ? "ADMIN_VISITLINKS_NEEDED_EMPTY"
              : "ADMIN_VISITLINKS_ADDED_EMPTY"
          }
          error={error}
          getId={(r) => r.id}
          getName={(r) => r.patient.name ?? r.id}
          getRowId={(r) => r.id}
          loading={loading}
          onRetry={() => void load()}
          rows={rows}
        />
      </div>
      {edit ? (
        <MeetingLinkDialog
          appointmentId={edit.row.id}
          mode={edit.mode}
          onClose={() => setEdit(null)}
          onDone={() => {
            setEdit(null);
            void load();
          }}
          onRefused={() => void load()}
          update={Boolean(edit.row.provider)}
        />
      ) : null}
    </div>
  );
}
