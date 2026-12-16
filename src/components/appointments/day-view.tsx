"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import {
  clinicToday,
  clockTime,
  type DayView as DayViewData,
} from "@/lib/appointments";
import type { PlainUiLabelKey } from "@/types";
import { cn } from "@/lib/utils";
import { useClinicContext } from "@/components/shell/clinic-context";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import Select from "@/components/ui/select";

type Clinic = { id: string; name: string };
const SERVICE_LABEL: Record<string, PlainUiLabelKey> = {
  endocrinologist: "COMMON_ROLE_ENDOCRINOLOGIST",
  nutritionist: "ADMIN_APPOINTMENTS_SERVICE_NUTRITIONIST",
  gym_trainer: "ADMIN_APPOINTMENTS_SERVICE_TRAINER",
  counselling: "ADMIN_APPOINTMENTS_SERVICE_COUNSELLING",
};
const chipText = (date: string) => {
  const d = new Date(`${date}T00:00:00Z`);
  const weekday = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    timeZone: "UTC",
  }).format(d);
  const month = new Intl.DateTimeFormat("en-GB", {
    month: "short",
    timeZone: "UTC",
  }).format(d);
  return `${weekday} ${Number(date.slice(8))} ${month}`;
};

/**
 * Day view (ADM-054): the clinic's next open days and, for the chosen day, one column per
 * practitioner with each visit's time, patient and mode. Needs `appointment.book`.
 */
export default function DayView({
  onOpen,
}: {
  onOpen: (appointmentId: string) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const context = useClinicContext();
  const [clinics, setClinics] = useState<Clinic[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [data, setData] = useState<DayViewData | null>(null);
  const [failed, setFailed] = useState<"not_found" | "error" | null>(null);

  // The sidebar clinic when one is chosen; otherwise the user's own clinics decide.
  useEffect(() => {
    if (context.clinicId) return;
    let live = true;
    apiRequest<{ clinics: Clinic[] }>("/api/patients/clinics")
      .then(({ data: r }) => live && setClinics(r.clinics))
      .catch(() => live && setClinics([]));
    return () => {
      live = false;
    };
  }, [context.clinicId]);

  const clinic = context.clinicId ?? picked ?? clinics?.[0]?.id ?? undefined;
  const ready = Boolean(context.clinicId) || clinics !== null;

  const load = useCallback(async () => {
    setFailed(null);
    try {
      const { data: result } = await apiRequest<DayViewData>(
        "/api/appointments/day-view",
        { params: { clinic, day: day ?? undefined } },
      );
      setData(result);
    } catch (failure) {
      setData(null);
      const kind = (failure as { kind?: string }).kind;
      setFailed(
        kind === "not_found" || kind === "forbidden" ? "not_found" : "error",
      );
    }
  }, [clinic, day]);
  useEffect(() => {
    if (!ready) return;
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [ready, load]);

  const today = clinicToday();
  const serviceName = (s: string | null) =>
    s && SERVICE_LABEL[s] ? t(SERVICE_LABEL[s]) : "";

  return (
    <Card className="grid gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">{t("ADMIN_DAYVIEW_TITLE")}</h2>
        {!context.clinicId && clinics && clinics.length > 1 ? (
          <label className="flex items-center gap-2 text-sm">
            {t("ADMIN_DAYVIEW_CLINIC_LABEL")}
            <Select
              className="w-52"
              onChange={(e) => {
                setPicked(e.target.value);
                setDay(null);
              }}
              value={clinic ?? ""}
            >
              {clinics.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </label>
        ) : null}
      </div>
      {failed ? (
        <div className="grid justify-items-start gap-2" role="alert">
          <p className="text-sm text-destructive">
            {t(
              failed === "not_found"
                ? "ERR_NOT_FOUND"
                : "ADMIN_DAYVIEW_LOAD_ERROR",
            )}
          </p>
          {failed === "error" ? (
            <LabelButton
              labelKey="COMMON_BUTTON_TRY_AGAIN"
              onClick={() => void load()}
              variant="outline"
            />
          ) : null}
        </div>
      ) : !data ? (
        <div aria-busy="true" className="min-h-16" />
      ) : (
        <>
          <ul
            aria-label={t("ADMIN_DAYVIEW_DAYS_ARIA")}
            className="flex flex-wrap gap-1"
          >
            {data.days.map((d) => (
              <li key={d}>
                <button
                  aria-pressed={d === data.day}
                  className={cn(
                    "rounded-full border px-3 py-1 text-sm",
                    d === data.day
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted",
                  )}
                  onClick={() => setDay(d)}
                  type="button"
                >
                  {d === today ? t("ADMIN_DAYVIEW_TODAY_CHIP") : chipText(d)}
                </button>
              </li>
            ))}
          </ul>
          {data.columns.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("ADMIN_DAYVIEW_EMPTY")}
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {data.columns.map((c) => (
                <section
                  className="grid content-start gap-2"
                  key={c.practitionerId}
                >
                  <h3 className="text-sm font-semibold">
                    {[serviceName(c.service), c.practitionerName]
                      .filter(Boolean)
                      .join(" · ")}
                  </h3>
                  <ul className="grid gap-1">
                    {c.visits.map((v) => (
                      <li key={v.id}>
                        <button
                          aria-label={t("ADMIN_DAYVIEW_TILE_ARIA", {
                            time: clockTime(v.startsAt),
                            patient:
                              v.patientName ??
                              t("ADMIN_APPOINTMENTS_NEW_PATIENT_BADGE"),
                            mode: t(
                              v.online
                                ? "ADMIN_APPOINTMENTS_ONLINE_CHIP"
                                : "ADMIN_APPOINTMENTS_IN_PERSON_CHIP",
                            ),
                          })}
                          className="grid w-full gap-0.5 rounded-md border p-2 text-left text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          onClick={() => onOpen(v.id)}
                          type="button"
                        >
                          <span className="font-medium">
                            {clockTime(v.startsAt)} ·{" "}
                            {v.patientName ??
                              t("ADMIN_APPOINTMENTS_NEW_PATIENT_BADGE")}
                          </span>
                          <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            {t(
                              v.online
                                ? "ADMIN_APPOINTMENTS_ONLINE_CHIP"
                                : "ADMIN_APPOINTMENTS_IN_PERSON_CHIP",
                            )}
                            {v.linkPending ? (
                              <Badge variant="warning">
                                {t("ADMIN_DAYVIEW_LINK_PENDING_BADGE")}
                              </Badge>
                            ) : null}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </Card>
  );
}
