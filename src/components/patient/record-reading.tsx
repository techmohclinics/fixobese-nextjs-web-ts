"use client";

import { useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { checkReading, type ReadingKind } from "@/lib/patient/reading";
import { useToast } from "@/providers/toast-provider";
import FormDialog from "@/components/ui/form-dialog";
import LabelButton from "@/components/ui/label-button";
import Select from "@/components/ui/select";
import TextField from "@/components/ui/text-field";

/**
 * "+ Record reading" (END-010): body fat or muscle mass, saved by the ERP with today's
 * date and the source "Recorded at clinic". One idempotency key per opening of the
 * dialog, so a retry after a timeout cannot create a second reading.
 */
export default function RecordReading({
  onSaved,
  patientId,
}: {
  patientId: string;
  onSaved: () => void;
}) {
  const { getUiLabel } = useUiLabels();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ReadingKind>("body_fat");
  const [value, setValue] = useState("");
  const key = useRef("");

  const start = () => {
    key.current = crypto.randomUUID();
    setKind("body_fat");
    setValue("");
    setOpen(true);
  };

  return (
    <>
      <LabelButton
        labelKey="ENDO_READING_ADD_BUTTON"
        onClick={start}
        variant="outline"
      />
      <FormDialog
        mode="add"
        onDone={() => {
          toast({
            message: getUiLabel("ENDO_READING_SAVED_TOAST"),
            tone: "success",
          });
          onSaved();
        }}
        onOpenChange={setOpen}
        onSave={async () => {
          const check = checkReading(kind, value);
          if (!check.ok) return;
          await apiRequest(
            `/api/patients/${encodeURIComponent(patientId)}/readings`,
            {
              method: "POST",
              headers: { "Idempotency-Key": key.current },
              body: { kind, value: check.value },
            },
          );
        }}
        open={open}
        titleKey="ENDO_READING_DIALOG_TITLE"
        validate={() => {
          const check = checkReading(kind, value);
          return check.ok ? null : { value: getUiLabel(check.key) };
        }}
      >
        {({ busy, errors }) => (
          <>
            <div className="grid gap-1">
              <label className="text-sm font-medium" htmlFor="reading-kind">
                {getUiLabel("ENDO_READING_MEASUREMENT_LABEL")}
              </label>
              <Select
                disabled={busy}
                id="reading-kind"
                onChange={(event) => setKind(event.target.value as ReadingKind)}
                value={kind}
              >
                <option value="body_fat">
                  {getUiLabel("ENDO_READING_MEASUREMENT_BODY_FAT")}
                </option>
                <option value="muscle_mass">
                  {getUiLabel("ENDO_READING_MEASUREMENT_MUSCLE_MASS")}
                </option>
              </Select>
            </div>
            <TextField
              aria-required="true"
              disabled={busy}
              errorMessage={errors.value}
              inputMode="decimal"
              labelKey="ENDO_READING_VALUE_LABEL"
              name="value"
              onChange={(event) => setValue(event.target.value)}
              placeholderKey="ENDO_READING_VALUE_PLACEHOLDER"
              required
              value={value}
            />
            <p className="text-xs text-muted-foreground">
              {getUiLabel("ENDO_READING_SOURCE_NOTE")}{" "}
              {getUiLabel("ENDO_READING_NO_OASIS_NOTE")}
            </p>
          </>
        )}
      </FormDialog>
    </>
  );
}
