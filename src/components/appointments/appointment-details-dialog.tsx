"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import {
  clockTime,
  formatFullDay,
  formatWhen,
  untilStart,
  type ApptDetail,
} from "@/lib/appointments";
import type { PlainUiLabelKey } from "@/types";
import { useToast } from "@/providers/toast-provider";
import {
  CancelPanel,
  MovePanel,
} from "@/components/appointments/appointment-actions";
import MeetingLinkDialog from "@/components/appointments/meeting-link-dialog";
import Badge from "@/components/ui/badge";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";

const STATUS_LABEL: Record<string, PlainUiLabelKey> = {
  Booked: "ADMIN_APPOINTMENTS_STATUS_BOOKED",
  Moved: "ADMIN_APPOINTMENTS_STATUS_MOVED",
  "Awaiting Outcome": "ADMIN_APPOINTMENTS_STATUS_AWAITING",
  Completed: "ADMIN_APPOINTMENTS_STATUS_COMPLETED",
  "Didn't Attend": "ADMIN_APPOINTMENTS_STATUS_DID_NOT_ATTEND",
  Cancelled: "ADMIN_APPOINTMENTS_STATUS_CANCELLED",
};
const SERVICE_LABEL: Record<string, PlainUiLabelKey> = {
  endocrinologist: "COMMON_ROLE_ENDOCRINOLOGIST",
  nutritionist: "ADMIN_APPOINTMENTS_SERVICE_NUTRITIONIST",
  gym_trainer: "ADMIN_APPOINTMENTS_SERVICE_TRAINER",
  counselling: "ADMIN_APPOINTMENTS_SERVICE_COUNSELLING",
};
const THROUGH_LABEL: Record<string, PlainUiLabelKey> = {
  portal: "ADMIN_APPT_DETAILS_THROUGH_PORTAL",
  app: "ADMIN_APPT_DETAILS_THROUGH_APP",
  desk: "ADMIN_APPT_DETAILS_THROUGH_DESK",
};
const PROVIDER_NAME = {
  google_meet: "Google Meet",
  zoom: "Zoom",
  other: "Online",
};
/** The ERP's refusals, worded by the screen. */
const REFUSAL: Record<string, PlainUiLabelKey> = {
  visit_not_open: "ADMIN_SCHED_ERROR_VISIT_NOT_OPEN",
  visit_not_started: "ADMIN_SCHED_ERROR_VISIT_NOT_STARTED",
};
type Outcome = "Completed" | "Didn't Attend";

type Props = {
  /** The visit to show; null keeps the dialog closed. */
  appointmentId: string | null;
  onClose: () => void;
  /** `appointment.book`: the actions are drawn only with it (the ERP checks again). */
  canBook: boolean;
  /** Called after a change the list should show (an outcome saved). */
  onChanged?: () => void;
};

/**
 * Appointment details (ADM-055) and Record outcome (ADM-056). The visit and its history
 * come from the ERP; the outcome buttons are drawn for a visit that has started, and
 * the outcome is shown as saved only once the ERP has confirmed it.
 */
export default function AppointmentDetailsDialog({
  appointmentId,
  canBook,
  onChanged,
  onClose,
}: Props) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const [visit, setVisit] = useState<ApptDetail | null>(null);
  const [failed, setFailed] = useState<"not_found" | "error" | null>(null);
  const [showMobile, setShowMobile] = useState(false);
  const [choice, setChoice] = useState<Outcome | null>(null);
  const [panel, setPanel] = useState<"move" | "cancel" | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const key = useRef<string | null>(null);

  const load = useCallback(async () => {
    if (!appointmentId) return;
    setFailed(null);
    try {
      const { data } = await apiRequest<ApptDetail>(
        `/api/appointments/${encodeURIComponent(appointmentId)}`,
      );
      setVisit(data);
    } catch (failure) {
      setVisit(null);
      const kind = (failure as { kind?: string }).kind;
      setFailed(
        kind === "not_found" || kind === "forbidden" ? "not_found" : "error",
      );
    }
  }, [appointmentId]);
  useEffect(() => {
    const go = setTimeout(() => {
      // A different visit starts clean.
      setVisit(null);
      setShowMobile(false);
      setChoice(null);
      setPanel(null);
      setNote(null);
      setRefusal(null);
      key.current = null;
      void load();
    }, 0);
    return () => clearTimeout(go);
  }, [load]);

  const save = async () => {
    if (!visit || !choice || busy) return;
    setBusy(true);
    setRefusal(null);
    key.current ??= crypto.randomUUID();
    const replaces =
      visit.status === "Completed" || visit.status === "Didn't Attend"
        ? visit.status
        : undefined;
    try {
      await apiRequest(
        `/api/appointments/${encodeURIComponent(visit.id)}/outcome`,
        {
          method: "POST",
          headers: { "Idempotency-Key": key.current },
          body: { outcome: choice, ...(replaces ? { replaces } : {}) },
        },
      );
      key.current = null;
      setChoice(null);
      toast({ message: t("ADMIN_OUTCOME_SAVED_TOAST"), tone: "success" });
      onChanged?.();
      await load();
    } catch (failure) {
      const { code, details } = failure as {
        code?: string;
        details?: { current?: string };
      };
      // A refusal means nothing was saved, so the next try may use a fresh key.
      if (code) key.current = null;
      if (code === "outcome_recorded" || (code && REFUSAL[code])) {
        setRefusal(
          code === "outcome_recorded"
            ? t("ADMIN_SCHED_ERROR_OUTCOME_RECORDED", {
                current: details?.current ?? "",
              })
            : t(REFUSAL[code!]),
        );
        setChoice(null);
        // Someone else may have changed the visit: show what it is now.
        await load();
      } else if (code === "conflict") {
        setRefusal(t("ERR_CONFLICT"));
        setChoice(null);
        await load();
      } else {
        setRefusal(t(errorToLabelKey(failure)));
      }
    } finally {
      setBusy(false);
    }
  };

  const now = new Date();
  const started = visit ? new Date(visit.startsAt) <= now : false;
  const open =
    visit?.status === "Booked" ||
    visit?.status === "Moved" ||
    visit?.status === "Awaiting Outcome";
  const recorded =
    visit?.status === "Completed" || visit?.status === "Didn't Attend";
  // Staff may change or cancel a visit that has not started, also inside the patient's window.
  const changeable =
    canBook &&
    !!visit &&
    !started &&
    (visit.status === "Booked" || visit.status === "Moved");
  const offered: Outcome[] =
    canBook && visit && started
      ? open
        ? ["Completed", "Didn't Attend"]
        : recorded
          ? [visit.status === "Completed" ? "Didn't Attend" : "Completed"]
          : []
      : [];
  const serviceName = (s: string | null) =>
    s && SERVICE_LABEL[s] ? t(SERVICE_LABEL[s]) : "";
  const outcomeText = (o: Outcome) =>
    t(
      o === "Completed"
        ? "ADMIN_OUTCOME_COMPLETED_BUTTON"
        : "ADMIN_OUTCOME_DID_NOT_ATTEND_BUTTON",
    );

  let body;
  if (failed)
    body = (
      <div className="grid justify-items-start gap-2" role="alert">
        <p className="text-sm">
          {t(
            failed === "not_found"
              ? "ERR_NOT_FOUND"
              : "ADMIN_APPT_DETAILS_LOAD_ERROR",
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
    );
  else if (!visit) body = <div aria-busy="true" className="min-h-24" />;
  else {
    const left = untilStart(visit.startsAt, now);
    const status = STATUS_LABEL[visit.status];
    body = (
      <div className="grid gap-4 text-sm">
        <div className="grid gap-0.5">
          <p className="text-base font-semibold">
            {visit.patient.name ?? t("ADMIN_APPOINTMENTS_NEW_PATIENT_BADGE")}
          </p>
          <p className="text-muted-foreground">{visit.patient.id}</p>
        </div>

        <section className="grid gap-1 rounded-lg border p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">
              {[serviceName(visit.service), visit.practitionerName]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <span className="text-muted-foreground">
              {t(
                visit.online
                  ? "ADMIN_APPOINTMENTS_ONLINE_CHIP"
                  : "ADMIN_APPOINTMENTS_IN_PERSON_CHIP",
              )}
            </span>
            <Badge variant="info">{status ? t(status) : visit.status}</Badge>
          </div>
          <p>{formatFullDay(visit.startsAt)}</p>
          <p className="text-muted-foreground">
            {t("ADMIN_APPT_DETAILS_LENGTH", {
              time: clockTime(visit.startsAt),
              relative: left
                ? t(
                    left.unit === "h"
                      ? "ADMIN_APPOINTMENTS_IN_HOURS"
                      : "ADMIN_APPOINTMENTS_IN_DAYS",
                    { n: left.n },
                  )
                : t("ADMIN_APPOINTMENTS_PAST"),
              minutes: visit.minutes,
            })}
          </p>
        </section>

        <p>
          {visit.online
            ? visit.provider
              ? t("ADMIN_APPT_DETAILS_VIDEO_CALL", {
                  provider: PROVIDER_NAME[visit.provider],
                  link: visit.linkUrl ?? t("ADMIN_APPT_DETAILS_LINK_HIDDEN"),
                })
              : t("ADMIN_APPT_DETAILS_LINK_NOT_ADDED")
            : visit.clinic}
        </p>
        {visit.sameVisit ? (
          <p>
            <span className="text-muted-foreground">
              {t("ADMIN_APPT_DETAILS_SAME_DAY_LABEL")}:{" "}
            </span>
            {serviceName(visit.sameVisit.service)} ·{" "}
            {clockTime(visit.sameVisit.startsAt)} ·{" "}
            {visit.sameVisit.practitionerName}
          </p>
        ) : null}
        {visit.uses ? (
          <p>
            <span className="text-muted-foreground">
              {t("ADMIN_APPT_DETAILS_USES_LABEL")}:{" "}
            </span>
            {visit.uses}
          </p>
        ) : null}
        <p>
          <span className="text-muted-foreground">
            {t("ADMIN_APPT_DETAILS_BOOKED_BY_LABEL")}:{" "}
          </span>
          {t(
            visit.bookedBy === "App"
              ? "ADMIN_APPT_DETAILS_BOOKED_BY_PATIENT"
              : "ADMIN_APPOINTMENTS_BOOKED_BY_CLINIC",
          )}
        </p>
        {visit.cancelled ? (
          <p>
            <span className="text-muted-foreground">
              {t("ADMIN_APPT_DETAILS_CANCELLED_LABEL")}:{" "}
            </span>
            {t("ADMIN_APPT_DETAILS_CANCELLED_BY", {
              who: t(
                visit.cancelled.by === "App"
                  ? "ADMIN_APPT_DETAILS_BOOKED_BY_PATIENT"
                  : "ADMIN_APPOINTMENTS_BOOKED_BY_CLINIC",
              ),
            })}
            {visit.cancelled.reason ? ` · ${visit.cancelled.reason}` : ""}
          </p>
        ) : null}

        {visit.history.length > 0 ? (
          <section className="grid gap-1">
            <h3 className="font-semibold">
              {t("ADMIN_APPT_DETAILS_HISTORY_TITLE")}
            </h3>
            <ul className="grid gap-1">
              {[...visit.history]
                .sort((a, b) => a.at.localeCompare(b.at))
                .map((h, i) => {
                  const who = h.by ?? t("ADMIN_APPT_DETAILS_STAFF_FALLBACK");
                  const moved =
                    h.fromTime && h.toTime && h.fromTime !== h.toTime;
                  const action = STATUS_LABEL[h.action]
                    ? t(STATUS_LABEL[h.action])
                    : h.action;
                  return (
                    <li key={`${h.at}-${i}`}>
                      {moved
                        ? t("ADMIN_APPT_DETAILS_HISTORY_MOVED", {
                            through: t(
                              THROUGH_LABEL[h.through] ??
                                "ADMIN_APPT_DETAILS_THROUGH_PORTAL",
                            ),
                            from: formatWhen(h.fromTime!),
                            to: formatWhen(h.toTime!),
                          })
                        : t("ADMIN_APPT_DETAILS_HISTORY_ENTRY", { action })}
                      <span className="text-muted-foreground">
                        {" · "}
                        {who} · {formatWhen(h.at)}
                      </span>
                    </li>
                  );
                })}
            </ul>
          </section>
        ) : null}

        {refusal ? (
          <p className="text-destructive" role="alert">
            {refusal}
          </p>
        ) : null}

        {linkOpen ? (
          <MeetingLinkDialog
            appointmentId={visit.id}
            mode="save"
            onClose={() => setLinkOpen(false)}
            onDone={() => {
              setLinkOpen(false);
              onChanged?.();
              void load();
            }}
            onRefused={(text) => {
              setLinkOpen(false);
              setRefusal(text);
              void load();
            }}
            update={Boolean(visit.provider)}
          />
        ) : null}
        {note ? <p role="status">{note}</p> : null}

        {panel === "move" ? (
          <MovePanel
            onBack={() => setPanel(null)}
            onDone={(paired) => {
              setPanel(null);
              setNote(paired);
              toast({ message: t("ADMIN_MOVE_SAVED_TOAST"), tone: "success" });
              onChanged?.();
              void load();
            }}
            onRefused={(text) => {
              setPanel(null);
              setRefusal(text);
              void load();
            }}
            visit={visit}
          />
        ) : panel === "cancel" ? (
          <CancelPanel
            onBack={() => setPanel(null)}
            onDone={() => {
              setPanel(null);
              toast({ message: t("ADMIN_CANCEL_DONE_TOAST"), tone: "success" });
              onChanged?.();
              void load();
            }}
            onRefused={(text) => {
              setPanel(null);
              setRefusal(text);
              onChanged?.();
              void load();
            }}
            visit={visit}
          />
        ) : choice ? (
          <section className="grid gap-2 rounded-lg border p-3">
            <h3 className="font-semibold">{t("ADMIN_OUTCOME_TITLE")}</h3>
            <p>
              {recorded
                ? t("ADMIN_OUTCOME_CORRECT_HELPER", {
                    current: outcomeText(visit.status as Outcome),
                    new: outcomeText(choice),
                  })
                : outcomeText(choice)}
            </p>
            <div className="flex gap-2">
              <LabelButton
                isLoading={busy}
                labelKey="ADMIN_OUTCOME_CONFIRM_BUTTON"
                onClick={() => void save()}
                type="button"
              />
              <LabelButton
                disabled={busy}
                labelKey="COMMON_BUTTON_CANCEL"
                onClick={() => setChoice(null)}
                type="button"
                variant="outline"
              />
            </div>
          </section>
        ) : (
          <div className="flex flex-wrap gap-2">
            {changeable ? (
              <>
                {visit.online ? (
                  <LabelButton
                    labelKey={
                      visit.provider
                        ? "ADMIN_VISITLINKS_UPDATE_BUTTON"
                        : "ADMIN_VISITLINKS_ADD_BUTTON"
                    }
                    onClick={() => setLinkOpen(true)}
                    type="button"
                    variant="outline"
                  />
                ) : null}
                <div className="grid gap-0.5">
                  <LabelButton
                    labelKey="ADMIN_APPT_DETAILS_CHANGE_BUTTON"
                    onClick={() => {
                      setRefusal(null);
                      setNote(null);
                      setPanel("move");
                    }}
                    type="button"
                    variant="outline"
                  />
                  <span className="text-xs text-muted-foreground">
                    {visit.canChange?.state === "until" && visit.canChange.until
                      ? t("ADMIN_APPT_DETAILS_CHANGE_SUB_PATIENT", {
                          datetime: formatWhen(visit.canChange.until),
                        })
                      : t("ADMIN_APPT_DETAILS_CHANGE_SUB_CLINIC")}
                  </span>
                </div>
                <div className="grid gap-0.5">
                  <LabelButton
                    labelKey="ADMIN_APPT_DETAILS_CANCEL_BUTTON"
                    onClick={() => {
                      setRefusal(null);
                      setNote(null);
                      setPanel("cancel");
                    }}
                    type="button"
                    variant="outline"
                  />
                  <span className="text-xs text-muted-foreground">
                    {t("ADMIN_APPT_DETAILS_CANCEL_SUB")}
                  </span>
                </div>
              </>
            ) : null}
            {offered.map((o) => (
              <LabelButton
                key={o}
                labelKey={
                  o === "Completed"
                    ? "ADMIN_APPT_DETAILS_COMPLETED_BUTTON"
                    : "ADMIN_APPT_DETAILS_DID_NOT_ATTEND_BUTTON"
                }
                onClick={() => {
                  setRefusal(null);
                  setChoice(o);
                }}
                type="button"
                variant="outline"
              />
            ))}
            {visit.patient.mobile ? (
              showMobile ? (
                <span className="self-center font-medium">
                  {visit.patient.mobile}
                </span>
              ) : (
                <LabelButton
                  labelKey="ADMIN_APPT_DETAILS_CALL_BUTTON"
                  onClick={() => setShowMobile(true)}
                  type="button"
                  variant="outline"
                />
              )
            ) : null}
          </div>
        )}
      </div>
    );
  }

  return (
    <Dialog
      footer={
        <LabelButton
          labelKey="COMMON_BUTTON_CLOSE"
          onClick={onClose}
          type="button"
          variant="outline"
        />
      }
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
      open={appointmentId !== null}
      title={t("ADMIN_APPT_DETAILS_TITLE")}
    >
      {body}
    </Dialog>
  );
}
