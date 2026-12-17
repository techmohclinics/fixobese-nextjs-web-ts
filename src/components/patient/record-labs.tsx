"use client";

import { useState } from "react";
import RecordLabsDialog from "@/components/patient/record-labs-dialog";
import LabelButton from "@/components/ui/label-button";

/** The "Record lab values" button and its dialog (ADM-123). */
export default function RecordLabs({
  onSaved,
  patientId,
}: {
  patientId: string;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <LabelButton
        labelKey="ADMIN_LABS_RECORD_BUTTON"
        onClick={() => setOpen(true)}
        type="button"
        variant="outline"
      />
      {open ? (
        <RecordLabsDialog
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            onSaved();
          }}
          patientId={patientId}
        />
      ) : null}
    </>
  );
}
