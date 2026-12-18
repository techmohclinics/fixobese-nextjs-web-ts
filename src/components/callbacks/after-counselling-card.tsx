"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { formatWhen } from "@/lib/appointments";
import {
  AFTER_PAGE_SIZE,
  type AfterCounselling,
  type AfterCounsellingRow,
} from "@/lib/after-counselling";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { useBookingFollowUp } from "@/components/appointments/booking-follow-up";
import BookAppointmentDialog from "@/components/appointments/book-appointment-dialog";
import { useClinicContext } from "@/components/shell/clinic-context";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";

/**
 * After the counselling session (ADM-070): patients whose session is completed and who have
 * no doctor or dietitian visit yet. Shown under the counselling table for a user who can
 * also book; the ERP's 403 (no `appointment.book`) hides it. The booking dialog opens for the
 * patient and clinic; its later steps (ADM-058 to ADM-063) preselect the combined service.
 */
export default function AfterCounsellingCard() {
  const { getUiLabel: t } = useUiLabels();
  const { clinicId, clinics } = useClinicContext();
  const [data, setData] = useState<AfterCounselling | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<unknown>(null);
  const [hidden, setHidden] = useState(false);
  const [booking, setBooking] = useState<AfterCounsellingRow | null>(null);
  const follow = useBookingFollowUp({
    canBook: true,
    onChanged: () => void load(),
  });
  const latest = useRef(0);

  const load = useCallback(async () => {
    const ticket = ++latest.current;
    try {
      const { data: result } = await apiRequest<AfterCounselling>(
        "/api/callbacks/after-counselling",
        {
          params: {
            clinic: clinicId ?? undefined,
            page,
            pageSize: AFTER_PAGE_SIZE,
          },
        },
      );
      if (ticket !== latest.current) return;
      setData(result);
      setError(null);
    } catch (failure) {
      if (ticket !== latest.current) return;
      if ((failure as { status?: number }).status === 403) setHidden(true);
      else setError(failure);
    }
  }, [clinicId, page]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);
  useEffect(() => {
    const go = setTimeout(() => setPage(1), 0);
    return () => clearTimeout(go);
  }, [clinicId]);

  if (hidden) return null;
  const clinicName = (id: string) =>
    clinics.find((c) => c.id === id)?.name ?? id;
  const pages = data ? Math.max(1, Math.ceil(data.total / AFTER_PAGE_SIZE)) : 1;

  return (
    <Card className="grid gap-3 p-4">
      <div>
        <h2 className="text-base font-semibold">
          {t("ADMIN_AFTERCOUNSEL_TITLE")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t("ADMIN_AFTERCOUNSEL_SUBTITLE")}
        </p>
      </div>
      {error ? (
        <div className="grid gap-2" role="alert">
          <p className="text-sm">{t(errorToLabelKey(error))}</p>
          <div>
            <LabelButton
              labelKey="COMMON_BUTTON_TRY_AGAIN"
              onClick={() => void load()}
              variant="outline"
            />
          </div>
        </div>
      ) : !data ? (
        <div aria-busy="true" className="min-h-12" />
      ) : data.rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t("ADMIN_AFTERCOUNSEL_EMPTY")}
        </p>
      ) : (
        <>
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-medium">
                  {t("ADMIN_AFTERCOUNSEL_COLUMN_PATIENT")}
                </th>
                <th className="py-1 pr-3 font-medium">
                  {t("ADMIN_AFTERCOUNSEL_COLUMN_CLINIC")}
                </th>
                <th className="py-1 pr-3 font-medium">
                  {t("ADMIN_AFTERCOUNSEL_COLUMN_SESSION")}
                </th>
                <th className="py-1" />
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr className="border-t" key={r.patient}>
                  <td className="py-2 pr-3">
                    <div className="font-medium">{r.name ?? r.patient}</div>
                    <div className="text-xs text-muted-foreground">
                      {r.patient}
                    </div>
                  </td>
                  <td className="py-2 pr-3">{clinicName(r.clinic)}</td>
                  <td className="py-2 pr-3">{formatWhen(r.sessionAt)}</td>
                  <td className="py-2 text-right">
                    {r.booked ? (
                      <Badge variant="success">
                        {t("ADMIN_AFTERCOUNSEL_BOOKED_BADGE")}
                      </Badge>
                    ) : (
                      <LabelButton
                        labelKey="ADMIN_AFTERCOUNSEL_BOOK_BUTTON"
                        onClick={() => setBooking(r)}
                        size="sm"
                        variant="outline"
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <p aria-live="polite">
              {t("COMMON_PAGER_FOOTER", {
                count: data.rows.length,
                total: data.total,
              })}
            </p>
            {pages > 1 ? (
              <nav
                aria-label={t("COMMON_PAGER_PAGE_ARIA", { page, pages })}
                className="flex items-center gap-2"
              >
                <button
                  className="min-h-9 rounded-md border px-3 disabled:opacity-50"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  type="button"
                >
                  {t("COMMON_PAGER_PREVIOUS")}
                </button>
                <button
                  className="min-h-9 rounded-md border px-3 disabled:opacity-50"
                  disabled={page >= pages}
                  onClick={() => setPage(page + 1)}
                  type="button"
                >
                  {t("COMMON_PAGER_NEXT")}
                </button>
              </nav>
            ) : null}
          </div>
        </>
      )}
      {booking ? (
        <BookAppointmentDialog
          clinicId={booking.clinic}
          onAddLink={(id) => {
            setBooking(null);
            void load();
            follow.addLink(id);
          }}
          onViewDetails={(id) => {
            setBooking(null);
            void load();
            follow.viewDetails(id);
          }}
          onOpenChange={(open) => {
            if (open) return;
            setBooking(null);
            void load();
          }}
          open
          service="endocrinologist_nutritionist"
          patient={{
            id: booking.patient,
            name: booking.name ?? booking.patient,
          }}
        />
      ) : null}
      {follow.node}
    </Card>
  );
}
