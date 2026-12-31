"use client";

import Link from "@/components/ui/app-link";
import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import type { ApptList } from "@/lib/appointments";
import type { CallbackList } from "@/lib/callbacks";
import type { PlainUiLabelKey } from "@/types";
import { useClinicContext } from "@/components/shell/clinic-context";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";

export const KPI_REFRESH_MS = 60_000;
/** A counselling visit still to be recorded: booked, moved or waiting for its outcome. */
const OPEN_STATUSES = ["Booked", "Moved", "Awaiting Outcome"];

type Tile = { value: number | null; failed: boolean };
const loading: Tile = { value: null, failed: false };

/**
 * One tile's number. Its own loading and error state, so one failing source never blanks the
 * others. Refetches every 60 s while the tab is visible and once when it becomes visible again.
 */
function useCount(enabled: boolean, load: () => Promise<number>) {
  const [tile, setTile] = useState<Tile>(loading);
  const latest = useRef(0);
  const run = useCallback(async () => {
    const ticket = ++latest.current;
    try {
      const value = await load();
      if (ticket === latest.current) setTile({ value, failed: false });
    } catch {
      if (ticket === latest.current) setTile({ value: null, failed: true });
    }
  }, [load]);
  useEffect(() => {
    if (!enabled) return;
    const first = setTimeout(() => void run(), 0);
    const every = setInterval(() => {
      if (document.visibilityState === "visible") void run();
    }, KPI_REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void run();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(first);
      clearInterval(every);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, run]);
  return { tile, retry: () => void run() };
}

function KpiTile({
  href,
  labelKey,
  tile,
  onRetry,
  plain,
}: {
  labelKey: PlainUiLabelKey;
  tile: Tile;
  href?: string;
  onRetry?: () => void;
  /** Shows "—" and is not a link (no data source yet). */
  plain?: boolean;
}) {
  const { getUiLabel: t } = useUiLabels();
  const caption = t(labelKey);
  const value = plain ? "—" : tile.value === null ? null : String(tile.value);
  const body = (
    <>
      {tile.failed && !plain ? (
        <span className="grid justify-items-start gap-1" role="alert">
          <span className="text-sm text-destructive">
            {t("ADMIN_KPI_ERROR")}
          </span>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={onRetry}
            type="button"
            variant="outline"
          />
        </span>
      ) : (
        <span
          aria-busy={value === null ? "true" : undefined}
          aria-label={
            value === null
              ? undefined
              : t("ADMIN_KPI_VALUE_ARIA", { label: caption, value })
          }
          className="text-2xl font-semibold"
          role={value === null ? undefined : "img"}
        >
          {value ?? " "}
        </span>
      )}
      <span className="text-sm text-muted-foreground">{caption}</span>
    </>
  );
  const linked = href && !plain && !tile.failed;
  return (
    <Card className="p-0">
      {linked ? (
        <Link
          className="grid gap-1 rounded-xl p-4 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          href={href}
        >
          {body}
        </Link>
      ) : (
        <div className="grid gap-1 p-4">{body}</div>
      )}
    </Card>
  );
}

/**
 * Today's four numbers (ADM-002). A tile is drawn only for a capability the user holds, and no
 * request is made for one that is not. Red flags open has no ERP source yet (C23, C26, C27), so
 * it shows "—" and is not a link.
 */
export default function KpiStrip({
  canAppointments,
  canCallbacks,
  canFlags,
}: {
  canAppointments: boolean;
  canCallbacks: boolean;
  canFlags: boolean;
}) {
  const { getUiLabel: t } = useUiLabels();
  const { clinicId } = useClinicContext();
  const clinic = clinicId ?? undefined;

  const today = useCount(
    canAppointments,
    useCallback(async () => {
      const { data } = await apiRequest<ApptList>("/api/appointments", {
        params: { tab: "today", clinic, page: 1, pageSize: 1 },
      });
      return data.counts.today;
    }, [clinic]),
  );
  const requests = useCount(
    canCallbacks,
    useCallback(async () => {
      const { data } = await apiRequest<CallbackList>("/api/callbacks", {
        params: { clinic, page: 1, pageSize: 1 },
      });
      return data.newCount;
    }, [clinic]),
  );
  const consults = useCount(
    canAppointments,
    useCallback(async () => {
      const { data } = await apiRequest<ApptList>("/api/appointments", {
        params: {
          tab: "today",
          service: "counselling",
          clinic,
          page: 1,
          pageSize: 100,
        },
      });
      return data.rows.filter((r) => OPEN_STATUSES.includes(r.status)).length;
    }, [clinic]),
  );

  if (!canAppointments && !canCallbacks && !canFlags) return null;
  return (
    <section
      aria-label={t("ADMIN_KPI_STRIP_ARIA")}
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {canAppointments ? (
        <KpiTile
          href="/appointments"
          labelKey="ADMIN_KPI_APPOINTMENTS_TODAY_LABEL"
          onRetry={today.retry}
          tile={today.tile}
        />
      ) : null}
      {canCallbacks ? (
        <KpiTile
          href="/counselling-sessions"
          labelKey="ADMIN_KPI_FIRST_CONSULT_REQUESTS_LABEL"
          onRetry={requests.retry}
          tile={requests.tile}
        />
      ) : null}
      {canFlags ? (
        <KpiTile
          labelKey="ADMIN_KPI_RED_FLAGS_OPEN_LABEL"
          plain
          tile={loading}
        />
      ) : null}
      {canAppointments ? (
        <KpiTile
          href="/appointments"
          labelKey="ADMIN_KPI_COUNSELLOR_CONSULTS_OPEN_LABEL"
          onRetry={consults.retry}
          tile={consults.tile}
        />
      ) : null}
    </section>
  );
}
