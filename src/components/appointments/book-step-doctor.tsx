"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { formatFullDay } from "@/lib/appointments";
import type { BookService, Practitioner } from "@/lib/booking";
import type { PackageTile } from "@/lib/package-tiles";
import { cn } from "@/lib/utils";
import Badge from "@/components/ui/badge";
import LabelButton from "@/components/ui/label-button";

/**
 * Step 3 "Choose the doctor" (ADM-059). The ERP lists the practitioners of this clinic for
 * the service, with the modes they offer and their next free day; nothing is worked out
 * here. A practitioner the app does not offer still shows, marked "front desk only", and
 * can be chosen. Exactly one is chosen.
 */
export default function BookStepDoctor({
  clinicId,
  onChange,
  service,
  serviceName,
  tile,
  value,
  withDietitian,
}: {
  clinicId: string;
  service: BookService;
  /** The service name for the card line and the header. */
  serviceName: string;
  /** The package counts for the header, when the ERP gave them. */
  tile: PackageTile | null;
  withDietitian: boolean;
  value: Practitioner | null;
  onChange: (practitioner: Practitioner | null) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [list, setList] = useState<Practitioner[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    setList(null);
    try {
      const { data } = await apiRequest<{ practitioners: Practitioner[] }>(
        "/api/scheduling/practitioners",
        { params: { clinic: clinicId, service } },
      );
      if (!Array.isArray(data.practitioners)) throw new Error("shape");
      setList(data.practitioners);
    } catch {
      setFailed(true);
    }
  }, [clinicId, service]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);

  const nextFree = (p: Practitioner) => {
    const dates = [
      p.inPerson ? p.nextFree.inPerson : null,
      p.online ? p.nextFree.online : null,
    ].filter((d): d is string => Boolean(d));
    if (dates.length === 0) return t("ADMIN_BOOK_DOCTOR_NO_FREE_TIME");
    const date = formatFullDay(dates.sort()[0]);
    return p.inPerson && p.online
      ? t("ADMIN_BOOK_DOCTOR_NEXT_FREE_BOTH", { date })
      : p.online
        ? t("ADMIN_BOOK_DOCTOR_NEXT_FREE_ONLINE", { date })
        : t("ADMIN_BOOK_DOCTOR_NEXT_FREE_IN_PERSON", { date });
  };

  return (
    <div className="grid gap-3">
      <h3 className="text-base font-semibold">{t("ADMIN_BOOK_STEP3_TITLE")}</h3>
      <p className="text-sm text-muted-foreground">
        {tile && tile.left !== null && tile.total !== null && !tile.trial
          ? t("ADMIN_BOOK_STEP3_HEADER", {
              service: serviceName,
              left: tile.left,
              total: tile.total,
            })
          : t("ADMIN_BOOK_STEP3_HEADER_PLAIN", { service: serviceName })}
      </p>
      {withDietitian ? (
        <p className="text-sm">
          {t("ADMIN_BOOK_DOCTOR_AUTO_NUTRITIONIST_NOTE")}
        </p>
      ) : null}
      {failed ? (
        <div className="grid justify-items-start gap-2" role="alert">
          <p className="text-sm text-destructive">
            {t("ADMIN_BOOK_DOCTOR_LOAD_ERROR")}
          </p>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load()}
            variant="outline"
          />
        </div>
      ) : list === null ? (
        <div aria-busy="true" className="min-h-16" />
      ) : list.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t("ADMIN_BOOK_DOCTOR_EMPTY")}
        </p>
      ) : (
        <ul aria-label={t("ADMIN_BOOK_DOCTORS_ARIA")} className="grid gap-2">
          {list.map((p) => (
            <li key={p.id}>
              <button
                aria-pressed={value?.id === p.id}
                className={cn(
                  "grid w-full gap-0.5 rounded-lg border p-3 text-left text-sm",
                  value?.id === p.id
                    ? "border-primary bg-primary/5"
                    : "hover:bg-muted",
                )}
                onClick={() => onChange(p)}
                type="button"
              >
                <span className="flex flex-wrap items-center gap-2 font-medium">
                  {p.name}
                  {!p.bookableInApp ? (
                    <Badge variant="neutral">
                      {t("ADMIN_BOOK_DOCTOR_FRONT_DESK_BADGE")}
                    </Badge>
                  ) : null}
                </span>
                {p.years !== null ? (
                  <span className="text-muted-foreground">
                    {t("ADMIN_BOOK_DOCTOR_EXPERIENCE", {
                      service: serviceName,
                      years: p.years,
                    })}
                  </span>
                ) : null}
                <span className="text-muted-foreground">{nextFree(p)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
