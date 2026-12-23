"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import type { PatientList } from "@/lib/patient/erp-patients";
import BookStepService, {
  OpenTrainersLink,
  type ServiceChoice,
} from "@/components/appointments/book-step-service";
import type { PackageTiles, TileService } from "@/lib/package-tiles";
import type {
  Booked,
  BookAppointmentType,
  BookService,
  Practitioner,
} from "@/lib/booking";
import BookStepDoctor from "@/components/appointments/book-step-doctor";
import BookStepTime, {
  type TimeChoice,
} from "@/components/appointments/book-step-time";
import {
  BookedScreen,
  BookSummary,
} from "@/components/appointments/book-summary";
import type { PlainUiLabelKey } from "@/types";
import Dialog from "@/components/ui/dialog";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import Radio from "@/components/ui/radio";
import { useClinicContext } from "@/components/shell/clinic-context";

type Clinic = { id: string; name: string; isLive: boolean };
export type BookingPatient = { id: string; name: string };
/** What the steps collect; later steps (ADM-058 to ADM-063) add to it. */
export type BookingDraft = { patient: BookingPatient | null; clinicId: string };

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Opened from a patient's page: the patient is fixed (ADM-057 AC-6). */
  patient?: BookingPatient;
  /** Opened with a clinic already chosen (Book another time). */
  clinicId?: string;
  /** Opened from the after-counselling card: this tile is chosen first in Step 2 (ADM-058 AC-6). */
  service?: TileService;
  /** The booking was made: the lists behind the dialog reload. */
  onBooked?: () => void;
  /** Booked screen: open the details dialog of the new visit (ADM-055). */
  onViewDetails?: (id: string) => void;
  /** Booked screen: add the meeting link of the new online visit (ADM-072). */
  onAddLink?: (id: string) => void;
};

const TILE_NAME: Record<TileService, PlainUiLabelKey> = {
  endocrinologist: "ADMIN_BOOK_TILE_ENDOCRINOLOGIST",
  nutritionist: "ADMIN_BOOK_TILE_NUTRITIONIST",
  gym_trainer: "ADMIN_BOOK_TILE_TRAINER",
  endocrinologist_nutritionist: "ADMIN_BOOK_TILE_COMBINED",
};

/**
 * Book appointment dialog (ADM-057): the shell with the step state and Step 1 'Which
 * clinic?'. The patient is searched on the server (nothing is filtered in the browser);
 * the clinics come from the server, which already limits them to the user's own.
 * Step 2 (what to book), 3 (the doctor), 4 (date and time), the summary and the booked
 * screen follow (ADM-058 to ADM-063).
 */
export default function BookAppointmentDialog({
  clinicId: presetClinic,
  onAddLink,
  onBooked,
  onOpenChange,
  onViewDetails,
  open,
  patient: presetPatient,
  service: presetService,
}: Props) {
  const { getUiLabel: t } = useUiLabels();
  const context = useClinicContext();
  const [step, setStep] = useState(1);
  const [patient, setPatient] = useState<BookingPatient | null>(
    presetPatient ?? null,
  );
  const [clinicId, setClinicId] = useState(presetClinic ?? "");
  const [touched, setTouched] = useState(false);
  const [choice, setChoice] = useState<ServiceChoice | null>(null);
  const [doctor, setDoctor] = useState<Practitioner | null>(null);
  const [time, setTime] = useState<TimeChoice | null>(null);
  /** The choices kept when the ERP sent the user back to Step 4. */
  const [draft, setDraft] = useState<TimeChoice | null>(null);
  const [types, setTypes] = useState<{
    main: BookAppointmentType[];
    diet: BookAppointmentType[];
  } | null>(null);
  const [typesFailed, setTypesFailed] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [booked, setBooked] = useState<Booked | null>(null);
  const [tiles, setTiles] = useState<PackageTiles | null>(null);
  const [clinics, setClinics] = useState<Clinic[] | null>(null);
  const [clinicsFailed, setClinicsFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<BookingPatient[]>([]);
  const [searchFailed, setSearchFailed] = useState(false);

  const loadClinics = useCallback(async () => {
    setClinicsFailed(false);
    try {
      const { data } = await apiRequest<{ clinics: Clinic[] }>(
        "/api/patients/clinics",
      );
      setClinics(data.clinics);
      // The user's current clinic is the default, when it can be booked.
      setClinicId((current) => {
        if (current) return current;
        const usual = data.clinics.find(
          (c) => c.id === context.clinicId && c.isLive,
        );
        return usual?.id ?? "";
      });
    } catch {
      setClinicsFailed(true);
    }
  }, [context.clinicId]);
  useEffect(() => {
    if (!open) return;
    const go = setTimeout(() => void loadClinics(), 0);
    return () => clearTimeout(go);
  }, [open, loadClinics]);

  // Server-side patient search, 300 ms after the last key.
  useEffect(() => {
    const text = query.trim();
    if (!open || presetPatient || text.length < 2) return;
    let live = true;
    const go = setTimeout(() => {
      apiRequest<PatientList>(
        `/api/patients?search=${encodeURIComponent(text)}&pageSize=20`,
      )
        .then(({ data }) => {
          if (!live) return;
          setSearchFailed(false);
          setMatches(data.rows.map((r) => ({ id: r.id, name: r.name })));
        })
        .catch(() => live && setSearchFailed(true));
    }, 300);
    return () => {
      live = false;
      clearTimeout(go);
    };
  }, [query, open, presetPatient]);

  // Step 4's appointment types, for the chosen doctor's service (guide v5, W1).
  const wantDietitian = Boolean(choice?.withDietitian);
  const doctorKey = doctor ? `${doctor.id}|${doctor.service ?? ""}` : "";
  const loadTypes = useCallback(async () => {
    if (!doctor) return;
    setTypesFailed(false);
    setTypes(null);
    const fetchTypes = async (service?: string) => {
      const { data } = await apiRequest<{
        appointmentTypes: BookAppointmentType[];
      }>("/api/scheduling/appointment-types", {
        params: service ? { service } : {},
      });
      return data.appointmentTypes;
    };
    try {
      const main = await fetchTypes(doctor.service ?? undefined);
      const diet = wantDietitian ? await fetchTypes("nutritionist") : main;
      setTypes({ main, diet });
    } catch {
      setTypesFailed(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctorKey, wantDietitian]);
  useEffect(() => {
    if (!open || step !== 4 || !doctor) return;
    const go = setTimeout(() => void loadTypes(), 0);
    return () => clearTimeout(go);
  }, [open, step, doctor, loadTypes]);

  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) {
      setStep(1);
      setChoice(null);
      setDoctor(null);
      setTime(null);
      setDraft(null);
      setTypes(null);
      setNotice(null);
      setBooked(null);
      setTiles(null);
      setTouched(false);
      setQuery("");
      setMatches([]);
      if (!presetPatient) setPatient(null);
      setClinicId(presetClinic ?? "");
    }
  };

  const ready =
    step === 1
      ? Boolean(patient && clinicId)
      : step === 2
        ? choice !== null
        : step === 3
          ? doctor !== null
          : time !== null;
  const doctorService: BookService =
    choice?.service === "nutritionist" ? "nutritionist" : "endocrinologist";
  const chosenTile =
    tiles?.tiles.find((x) => x.service === choice?.service) ?? null;
  const serviceName = choice ? t(TILE_NAME[choice.service]) : "";
  const clinicName = clinics?.find((c) => c.id === clinicId)?.name ?? "";
  const back = () => {
    setNotice(null);
    setStep(step - 1);
  };
  const trainers =
    step === 2 &&
    tiles?.tiles.find((x) => x.service === choice?.service)?.opensTrainers;
  const header =
    patient && step <= 4 && !booked
      ? tiles?.packageName
        ? t("ADMIN_BOOK_STEP_HEADER", {
            step,
            patient: patient.name,
            package: tiles.packageName,
          })
        : t("ADMIN_BOOK_STEP_HEADER_NO_PACKAGE", {
            step,
            patient: patient.name,
          })
      : null;

  return (
    <Dialog
      footer={
        <div className="flex gap-2">
          {step > 1 && !booked ? (
            <LabelButton
              labelKey="ADMIN_BOOK_BACK_BUTTON"
              onClick={back}
              type="button"
              variant="outline"
            />
          ) : null}
          {booked || step === 5 ? null : trainers ? (
            <OpenTrainersLink />
          ) : (
            <LabelButton
              disabled={!ready}
              labelKey="COMMON_BUTTON_CONTINUE"
              onClick={() => {
                if (!ready) return setTouched(true);
                setNotice(null);
                setStep(step + 1);
              }}
              type="button"
            />
          )}
        </div>
      }
      onOpenChange={close}
      open={open}
      title={t("ADMIN_BOOK_TITLE")}
    >
      <div className="grid gap-4">
        {header ? (
          <p className="text-sm text-muted-foreground">{header}</p>
        ) : null}
        {step === 1 ? (
          <>
            <h3 className="text-base font-semibold">
              {t("ADMIN_BOOK_STEP1_TITLE")}
            </h3>
            <div className="grid gap-1">
              <label className="text-sm font-medium" htmlFor="book-patient">
                {t("ADMIN_BOOK_PATIENT_LABEL")}
                <span aria-hidden="true"> *</span>
              </label>
              {presetPatient ? (
                <p className="text-sm" id="book-patient">
                  {presetPatient.name} · {presetPatient.id}
                </p>
              ) : (
                <>
                  <Input
                    aria-required="true"
                    autoComplete="off"
                    id="book-patient"
                    maxLength={140}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setPatient(null);
                    }}
                    placeholder={t("ADMIN_BOOK_PATIENT_PLACEHOLDER")}
                    value={patient ? patient.name : query}
                  />
                  {!patient &&
                  matches.length > 0 &&
                  query.trim().length >= 2 ? (
                    <ul
                      aria-label={t("ADMIN_BOOK_PATIENT_RESULTS_ARIA")}
                      className="grid max-h-40 overflow-auto rounded-md border"
                    >
                      {matches.map((m) => (
                        <li key={m.id}>
                          <button
                            className="w-full px-3 py-1.5 text-left text-sm hover:bg-muted"
                            onClick={() => setPatient(m)}
                            type="button"
                          >
                            {m.name} · {m.id}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {searchFailed ? (
                    <p className="text-sm text-destructive" role="alert">
                      {t("ADMIN_BOOK_PATIENT_SEARCH_ERROR")}
                    </p>
                  ) : null}
                  {touched && !patient ? (
                    <p className="text-sm text-destructive" role="alert">
                      {t("ADMIN_BOOK_PATIENT_REQUIRED")}
                    </p>
                  ) : null}
                </>
              )}
            </div>
            <fieldset className="grid gap-2 border-0 p-0">
              <legend className="text-sm font-medium">
                {t("ADMIN_BOOK_CLINIC_LABEL")}
                <span aria-hidden="true"> *</span>
              </legend>
              {clinicsFailed ? (
                <div className="grid gap-2">
                  <p className="text-sm text-destructive" role="alert">
                    {t("ADMIN_BOOK_CLINICS_ERROR")}
                  </p>
                  <div>
                    <LabelButton
                      labelKey="COMMON_BUTTON_TRY_AGAIN"
                      onClick={() => void loadClinics()}
                      variant="outline"
                    />
                  </div>
                </div>
              ) : clinics === null ? (
                <div aria-busy="true" className="min-h-12" />
              ) : (
                clinics.map((c) => (
                  <div className="rounded-md border p-3" key={c.id}>
                    <Radio
                      checked={clinicId === c.id}
                      disabled={!c.isLive}
                      label={c.name}
                      name="book-clinic"
                      onChange={() => setClinicId(c.id)}
                    />
                    {!c.isLive ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {t("ADMIN_BOOK_CLINIC_NOT_LIVE_HELPER")}
                      </p>
                    ) : null}
                  </div>
                ))
              )}
              {touched && !clinicId && clinics ? (
                <p className="text-sm text-destructive" role="alert">
                  {t("ADMIN_BOOK_CLINIC_REQUIRED")}
                </p>
              ) : null}
            </fieldset>
          </>
        ) : null}
        {step === 2 && patient ? (
          <BookStepService
            onChange={setChoice}
            onLoaded={setTiles}
            patientId={patient.id}
            preselect={presetService}
            value={choice}
          />
        ) : null}
        {step === 3 && choice && !booked ? (
          <BookStepDoctor
            clinicId={clinicId}
            onChange={(p) => {
              setDoctor(p);
              setTime(null);
              setDraft(null);
            }}
            service={doctorService}
            serviceName={serviceName}
            tile={chosenTile}
            value={doctor}
            withDietitian={choice.withDietitian}
          />
        ) : null}
        {step === 4 && doctor && !booked && typesFailed ? (
          <div className="grid justify-items-start gap-2" role="alert">
            <p className="text-sm text-destructive">
              {t("ADMIN_BOOK_TYPES_LOAD_ERROR")}
            </p>
            <LabelButton
              labelKey="COMMON_BUTTON_TRY_AGAIN"
              onClick={() => void loadTypes()}
              variant="outline"
            />
          </div>
        ) : step === 4 && doctor && !booked && !types ? (
          <div aria-busy="true" className="min-h-16" />
        ) : step === 4 && patient && doctor && choice && types && !booked ? (
          <BookStepTime
            clinicId={clinicId}
            notice={notice}
            onChange={setTime}
            patientId={patient.id}
            practitioner={doctor}
            dietTypes={types.diet}
            types={types.main}
            value={time ?? draft}
            withDietitian={choice.withDietitian}
          />
        ) : null}
        {step === 5 && patient && doctor && time && !booked ? (
          <BookSummary
            data={{
              patientId: patient.id,
              clinicId,
              clinicName,
              practitioner: doctor,
              serviceName,
              time,
            }}
            onBooked={(b) => {
              setBooked(b);
              onBooked?.();
            }}
            onRefused={(text) => {
              // Back to the time step with the choices kept; the time itself is chosen again.
              setNotice(text);
              setDraft(time ? { ...time, startsAt: "", paired: null } : null);
              setTime(null);
              setStep(4);
            }}
          />
        ) : null}
        {booked ? (
          <BookedScreen
            booked={booked}
            onAddLink={onAddLink}
            onDone={() => close(false)}
            onViewDetails={onViewDetails}
          />
        ) : null}
      </div>
    </Dialog>
  );
}
