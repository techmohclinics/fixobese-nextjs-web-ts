"use client";

import Link from "@/components/ui/app-link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { PlainUiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import {
  formatClinicDate,
  type MedicineStatus,
  type PrescriptionsCardData,
} from "@/lib/patient";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import PdfViewer from "@/components/ui/pdf-viewer";
import { SkeletonBlock } from "@/components/ui/skeleton-variants";

const STATUS = {
  ONGOING: { key: "MEDICINE_STATUS_ONGOING_BADGE", variant: "info" },
  FINISHED: { key: "MEDICINE_STATUS_FINISHED_BADGE", variant: "neutral" },
  STOPPED: { key: "MEDICINE_STATUS_STOPPED_BADGE", variant: "destructive" },
} as const satisfies Record<
  MedicineStatus,
  { key: PlainUiLabelKey; variant: "info" | "neutral" | "destructive" }
>;

type Props = {
  patientId: string;
  /** Portal-owned buttons (Prescribe, See dose history); only the Endocrinologist passes them. */
  prescriptionActions?: ReactNode;
  /** Endocrinologist: "Prescribe" for this patient, shown only when the ERP says `can_prescribe` (END-009). */
  prescribe?: { href: string; patientName: string };
  /** Endocrinologist: "See dose history" opens the Medicines tab. */
  onSeeDoseHistory?: () => void;
  /** Dietitian and trainer: shows "View only — so you know". */
  viewOnly?: boolean;
  /** The trainer reuses the card as "Health notes". */
  titleKey?: PlainUiLabelKey;
};

/**
 * Prescriptions (SHR-008): PDF chips and current medicines, read only. Loads its
 * own data so a failure stays inside the card. The PDF opens through a same-origin
 * proxy; this card never builds a storage URL and never calls a prescribe API.
 */
export default function PrescriptionsCard({
  patientId,
  prescriptionActions,
  prescribe,
  onSeeDoseHistory,
  titleKey = "PATIENT_RX_TITLE",
  viewOnly = false,
}: Props) {
  const { getUiLabel } = useUiLabels();
  const [data, setData] = useState<PrescriptionsCardData | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [open, setOpen] = useState<{ id: string; fileName: string } | null>(
    null,
  );

  const load = useCallback(async () => {
    try {
      const { data: card } = await apiRequest<PrescriptionsCardData>(
        `/api/patients/${encodeURIComponent(patientId)}/prescriptions`,
      );
      setData(card);
      setError(null);
    } catch (failure) {
      setData(null);
      setError(failure);
    }
  }, [patientId]);

  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);

  // "Current" goes on the most recently issued line (Dietitian FRD 5.2).
  const latestName = data?.medicines
    .filter((m) => m.issuedOn)
    .sort((a, b) =>
      (b.issuedOn ?? "").localeCompare(a.issuedOn ?? ""),
    )[0]?.name;

  let body: ReactNode = <SkeletonBlock lines={3} />;
  if (error) {
    body = (
      <div className="grid justify-items-start gap-2" role="alert">
        <p className="text-sm text-destructive">
          {getUiLabel(errorToLabelKey(error))}
        </p>
        <LabelButton
          labelKey="COMMON_BUTTON_TRY_AGAIN"
          onClick={() => void load()}
          variant="outline"
        />
      </div>
    );
  } else if (data) {
    body = (
      <>
        {data.prescriptions.length === 0 && data.medicines.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {getUiLabel("PATIENT_RX_EMPTY")}
          </p>
        ) : null}
        {data.prescriptions.length ? (
          <div className="flex flex-wrap gap-2">
            {data.prescriptions.map((rx) => (
              <button
                aria-label={getUiLabel("PATIENT_RX_PDF_CHIP_ARIA", {
                  rxId: rx.rxNumber,
                })}
                className="min-h-8 rounded-full border bg-card px-3 text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                key={rx.id}
                onClick={() => setOpen({ id: rx.id, fileName: rx.fileName })}
                type="button"
              >
                {getUiLabel("PATIENT_RX_PDF_CHIP", { rxId: rx.rxNumber })}
              </button>
            ))}
          </div>
        ) : null}
        {data.medicines.length ? (
          <section aria-labelledby="rx-medicines" className="grid gap-2">
            <h3 className="text-sm font-semibold" id="rx-medicines">
              {getUiLabel("PATIENT_RX_CURRENT_MEDICINES_TITLE")}
            </h3>
            <ul className="grid gap-3" role="list">
              {data.medicines.map((medicine) => (
                <li className="grid gap-0.5 text-sm" key={medicine.name}>
                  <span className="flex flex-wrap items-center gap-2 font-medium">
                    {getUiLabel("PATIENT_RX_ROW_LABEL", {
                      medicine: medicine.name,
                      dose: medicine.dose,
                    })}
                    {medicine.name === latestName ? (
                      <Badge variant="default">
                        {getUiLabel("PATIENT_RX_CURRENT_BADGE")}
                      </Badge>
                    ) : null}
                    {medicine.status ? (
                      <Badge variant={STATUS[medicine.status].variant}>
                        {getUiLabel(STATUS[medicine.status].key)}
                      </Badge>
                    ) : null}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {[
                      medicine.issuedOn
                        ? getUiLabel("PATIENT_RX_ISSUED_LABEL", {
                            date: formatClinicDate(medicine.issuedOn),
                          })
                        : null,
                      medicine.prescriber,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {medicine.steps.map((step) => (
                    <span className="text-xs" key={step}>
                      {step}
                    </span>
                  ))}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </>
    );
  }

  return (
    <Card className="grid gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{getUiLabel(titleKey)}</h2>
        {prescriptionActions ?? (
          <div className="flex flex-wrap gap-2">
            {onSeeDoseHistory ? (
              <button
                className="min-h-10 rounded-md border px-3 text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                onClick={onSeeDoseHistory}
                type="button"
              >
                {getUiLabel("ENDO_PATIENT_SEE_DOSE_HISTORY")}
              </button>
            ) : null}
            {prescribe && data?.canPrescribe ? (
              <Link
                aria-label={getUiLabel("ENDO_PATIENT_PRESCRIBE_ARIA", {
                  patient: prescribe.patientName,
                })}
                className="inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                href={prescribe.href}
              >
                {getUiLabel("ENDO_PATIENT_PRESCRIBE_BUTTON")}
              </Link>
            ) : null}
          </div>
        )}
      </div>
      {viewOnly ? (
        <p className="text-xs text-muted-foreground">
          {getUiLabel("PATIENT_RX_VIEW_ONLY_NOTE")}
        </p>
      ) : null}
      {body}
      {open ? (
        <PdfViewer
          fileName={open.fileName}
          onOpenChange={(next) => {
            if (!next) setOpen(null);
          }}
          open
          src={`/api/prescriptions/${encodeURIComponent(open.id)}/pdf`}
        />
      ) : null}
    </Card>
  );
}
