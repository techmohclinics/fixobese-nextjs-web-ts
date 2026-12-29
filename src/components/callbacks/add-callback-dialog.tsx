"use client";

import { useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import {
  BEST_TIMES,
  CALLBACK_SOURCES,
  HELP_WITH,
  isMobile,
  isPersonName,
  type Callback,
} from "@/lib/callbacks";
import type { PlainUiLabelKey } from "@/types";
import { refusalText } from "@/components/appointments/refusal";
import { useToast } from "@/providers/toast-provider";
import Dialog from "@/components/ui/dialog";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import Select from "@/components/ui/select";
import Textarea from "@/components/ui/textarea";

const HELP_LABEL: Record<(typeof HELP_WITH)[number], PlainUiLabelKey> = {
  "Weight loss": "ADMIN_CALLBACK_HELP_WEIGHT",
  "Diabetes / metabolic": "ADMIN_CALLBACK_HELP_DIABETES",
  "PCOS / hormones": "ADMIN_CALLBACK_HELP_PCOS",
  "Not sure yet": "ADMIN_CALLBACK_HELP_NOT_SURE",
};
const TIME_LABEL: Record<(typeof BEST_TIMES)[number], PlainUiLabelKey> = {
  Morning: "ADMIN_CALLBACK_TIME_MORNING",
  Afternoon: "ADMIN_CALLBACK_TIME_AFTERNOON",
  Evening: "ADMIN_CALLBACK_TIME_EVENING",
};
const SOURCE_LABEL: Record<(typeof CALLBACK_SOURCES)[number], PlainUiLabelKey> =
  {
    WhatsApp: "ADMIN_CALLBACKS_SOURCE_WHATSAPP",
    "Phone call": "ADMIN_CALLBACKS_SOURCE_PHONE",
  };

type Clinic = { id: string; name: string };

/**
 * Add call-back request (ADM-067): an enquiry that came by WhatsApp or phone. Fields are
 * checked here first; the row appears only after the ERP confirmed (one Idempotency-Key per
 * attempt, renewed when a field changes).
 */
export default function AddCallbackDialog({
  clinics,
  defaultClinic,
  onClose,
  onDone,
}: {
  clinics: Clinic[];
  defaultClinic: string | null;
  onClose: () => void;
  onDone: (created: Callback) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const [clinic, setClinic] = useState(defaultClinic ?? clinics[0]?.id ?? "");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [source, setSource] = useState<string>(CALLBACK_SOURCES[0]);
  const [help, setHelp] = useState("");
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverFields, setServerFields] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = useRef<string | null>(null);

  const nameBad = !isPersonName(name);
  const mobileBad = !isMobile(mobile);
  const noteBad = note.trim().length > 300;
  const invalid = nameBad || mobileBad || noteBad || !clinic;
  const edit =
    <T,>(set: (v: T) => void, field?: string) =>
    (v: T) => {
      set(v);
      key.current = null;
      if (field) setServerFields((f) => f.filter((x) => x !== field));
    };
  const show = (field: string, bad: boolean, filled: boolean) =>
    serverFields.includes(field) || (bad && (touched[field] || filled));

  const save = async () => {
    if (invalid || busy) return;
    setBusy(true);
    setError(null);
    try {
      key.current ??= crypto.randomUUID();
      const { data } = await apiRequest<Callback>("/api/callbacks", {
        method: "POST",
        headers: { "Idempotency-Key": key.current },
        body: {
          clinic,
          name: name.trim(),
          mobile: mobile.trim(),
          source,
          helpWith: help || null,
          bestTime: time || null,
          note: note.trim() || null,
        },
      });
      key.current = null;
      toast({ message: t("ADMIN_CALLBACK_ADDED_TOAST"), tone: "success" });
      onDone(data);
    } catch (failure) {
      const { code, details } = failure as {
        code?: string;
        details?: { fields?: string[] };
      };
      if (code) key.current = null;
      if (code === "validation_error" && details?.fields?.length) {
        setServerFields(
          details.fields.map((f) => (f === "person_name" ? "name" : f)),
        );
      } else setError(refusalText(failure, t) ?? t(errorToLabelKey(failure)));
    } finally {
      setBusy(false);
    }
  };

  const blur = (f: string) => () => setTouched((x) => ({ ...x, [f]: true }));
  return (
    <Dialog
      footer={
        <>
          <LabelButton
            disabled={busy}
            labelKey="COMMON_BUTTON_CANCEL"
            onClick={onClose}
            type="button"
            variant="outline"
          />
          <LabelButton
            disabled={invalid}
            isLoading={busy}
            labelKey="COMMON_BUTTON_SAVE"
            onClick={() => void save()}
            type="button"
          />
        </>
      }
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
      open
      title={t("ADMIN_CALLBACK_ADD_TITLE")}
    >
      <div className="grid gap-3">
        {clinics.length > 1 ? (
          <label className="grid gap-1">
            <span className="font-medium">
              {t("ADMIN_CALLBACKS_COLUMN_CLINIC")}
              <span aria-hidden="true" className="ml-0.5 text-destructive">
                *
              </span>
            </span>
            <Select
              onChange={(e) => edit(setClinic)(e.target.value)}
              value={clinic}
            >
              {clinics.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </label>
        ) : null}
        <label className="grid gap-1">
          <span className="font-medium">
            {t("ADMIN_CALLBACK_ADD_NAME_LABEL")}
            <span aria-hidden="true" className="ml-0.5 text-destructive">
              *
            </span>
          </span>
          <Input
            aria-invalid={show("name", nameBad, name !== "")}
            aria-required="true"
            onBlur={blur("name")}
            placeholder={t("ADMIN_CALLBACK_NAME_PLACEHOLDER")}
            onChange={(e) => edit(setName, "name")(e.target.value)}
            value={name}
          />
        </label>
        {show("name", nameBad, name !== "") ? (
          <span className="text-sm text-destructive" role="alert">
            {t("ADMIN_CALLBACK_NAME_ERROR")}
          </span>
        ) : null}
        <label className="grid gap-1">
          <span className="font-medium">
            {t("ADMIN_CALLBACK_ADD_MOBILE_LABEL")}
            <span aria-hidden="true" className="ml-0.5 text-destructive">
              *
            </span>
          </span>
          <Input
            aria-invalid={show("mobile", mobileBad, mobile !== "")}
            aria-required="true"
            inputMode="numeric"
            onBlur={blur("mobile")}
            placeholder={t("ADMIN_CALLBACK_MOBILE_PLACEHOLDER")}
            onChange={(e) => edit(setMobile, "mobile")(e.target.value)}
            value={mobile}
          />
        </label>
        <span className="text-sm text-muted-foreground">
          {t("ADMIN_CALLBACK_ADD_MOBILE_HELPER")}
        </span>
        {show("mobile", mobileBad, mobile !== "") ? (
          <span className="text-sm text-destructive" role="alert">
            {t("ADMIN_CALLBACK_MOBILE_ERROR")}
          </span>
        ) : null}
        <label className="grid gap-1">
          <span className="font-medium">
            {t("ADMIN_CALLBACK_ADD_SOURCE_LABEL")}
          </span>
          <Select
            onChange={(e) => edit(setSource)(e.target.value)}
            value={source}
          >
            {CALLBACK_SOURCES.map((s) => (
              <option key={s} value={s}>
                {t(SOURCE_LABEL[s])}
              </option>
            ))}
          </Select>
        </label>
        <label className="grid gap-1">
          <span className="font-medium">
            {t("ADMIN_CALLBACK_ADD_HELP_LABEL")}
          </span>
          <Select onChange={(e) => edit(setHelp)(e.target.value)} value={help}>
            <option value="" />
            {HELP_WITH.map((h) => (
              <option key={h} value={h}>
                {t(HELP_LABEL[h])}
              </option>
            ))}
          </Select>
        </label>
        <label className="grid gap-1">
          <span className="font-medium">
            {t("ADMIN_CALLBACK_ADD_BEST_TIME_LABEL")}
          </span>
          <Select onChange={(e) => edit(setTime)(e.target.value)} value={time}>
            <option value="" />
            {BEST_TIMES.map((b) => (
              <option key={b} value={b}>
                {t(TIME_LABEL[b])}
              </option>
            ))}
          </Select>
        </label>
        <label className="grid gap-1">
          <span className="font-medium">
            {t("ADMIN_CALLBACK_ADD_NOTE_LABEL")}
          </span>
          <Textarea
            aria-invalid={noteBad || serverFields.includes("note")}
            onChange={(e) => edit(setNote, "note")(e.target.value)}
            placeholder={t("ADMIN_CALLBACK_NOTE_PLACEHOLDER")}
            rows={3}
            value={note}
          />
        </label>
        <span
          className={
            noteBad || serverFields.includes("note")
              ? "text-sm text-destructive"
              : "text-sm text-muted-foreground"
          }
        >
          {noteBad || serverFields.includes("note")
            ? t("ADMIN_CALLBACK_NOTE_ERROR")
            : t("ADMIN_CALLBACK_NOTE_HELPER")}
        </span>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <p className="text-xs text-muted-foreground">
          {t("COMMON_DIALOG_REQUIRED_NOTE")}
        </p>
      </div>
    </Dialog>
  );
}
