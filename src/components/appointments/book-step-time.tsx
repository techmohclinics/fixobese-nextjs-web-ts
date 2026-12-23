"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { clockTime, type FreeDays, type FreeSlots } from "@/lib/appointments";
import type { NutritionistAfter, Practitioner } from "@/lib/booking";
import type { AppointmentType } from "@/lib/package-tiles";
import { cn } from "@/lib/utils";
import LabelButton from "@/components/ui/label-button";
import Radio from "@/components/ui/radio";
import Select from "@/components/ui/select";

export type BookMode = "in_person" | "online";
export type TimeChoice = {
  mode: BookMode;
  typeId: string;
  /** The dietitian's visit type, when the booking includes the dietitian. */
  dietitianTypeId: string | null;
  day: string;
  /** Exactly as `free_slots` gave it (UTC), sent back to `book` unchanged. */
  startsAt: string;
  paired: { name: string; startsAt: string } | null;
};

const dayName = (date: string) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));

/**
 * Step 4 "Pick a date and time" (ADM-060, ADM-061, ADM-062). The ERP gives the open days and
 * the free times; the user picks one. With the dietitian, the dietitian right after the doctor
 * is previewed for the chosen time (the booking may still choose differently).
 * `onChange` gets null until the choice is complete.
 */
export default function BookStepTime({
  clinicId,
  notice,
  onChange,
  patientId,
  practitioner,
  types,
  dietTypes = types,
  value,
  withDietitian,
}: {
  clinicId: string;
  patientId: string;
  practitioner: Practitioner;
  types: AppointmentType[];
  /** The dietitian's own list (guide v5 filters types by service); the same list when not given. */
  dietTypes?: AppointmentType[];
  withDietitian: boolean;
  value: TimeChoice | null;
  onChange: (choice: TimeChoice | null) => void;
  /** Why the user is back here (slot taken, no dietitian). */
  notice: string | null;
}) {
  const { getUiLabel: t } = useUiLabels();
  const firstMode: BookMode = practitioner.inPerson ? "in_person" : "online";
  const [mode, setMode] = useState<BookMode>(value?.mode ?? firstMode);
  const [typeId, setTypeId] = useState(value?.typeId ?? types[0]?.id ?? "");
  const [dietTypeId, setDietTypeId] = useState(
    value?.dietitianTypeId ?? dietTypes[0]?.id ?? "",
  );
  const [days, setDays] = useState<FreeDays | null>(null);
  const [day, setDay] = useState<string | null>(value?.day ?? null);
  const [slots, setSlots] = useState<FreeSlots | null>(null);
  const [startsAt, setStartsAt] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [paired, setPaired] = useState<
    | { state: "idle" }
    | { state: "loading" }
    | { state: "none" }
    | { state: "error" }
    | { state: "ok"; name: string; startsAt: string }
  >({ state: "idle" });
  const seeded = useRef(value?.startsAt ?? null);

  const type = types.find((x) => x.id === typeId);
  const onlineOk = practitioner.online && (type?.onlineAllowed ?? true);
  const base = {
    clinic: clinicId,
    practitioner: practitioner.id,
    type: typeId,
    mode,
    patient: patientId,
  };

  const loadDays = useCallback(async () => {
    if (!typeId) return;
    setFailed(false);
    setDays(null);
    try {
      const { data } = await apiRequest<FreeDays>("/api/scheduling/free-days", {
        params: {
          clinic: clinicId,
          practitioner: practitioner.id,
          type: typeId,
          mode,
          patient: patientId,
        },
      });
      setDays(data);
      setDay(
        (current) =>
          current ??
          data.nextDay ??
          data.days.find((d) => d.free)?.date ??
          data.days[0]?.date ??
          null,
      );
    } catch {
      setFailed(true);
    }
  }, [clinicId, practitioner.id, typeId, mode, patientId]);
  useEffect(() => {
    const go = setTimeout(() => void loadDays(), 0);
    return () => clearTimeout(go);
  }, [loadDays]);

  useEffect(() => {
    if (!day || !typeId) return;
    let live = true;
    const go = setTimeout(() => {
      setSlots(null);
      apiRequest<FreeSlots>("/api/scheduling/free-slots", {
        params: { ...base, day },
      })
        .then(({ data }) => {
          if (!live) return;
          setSlots(data);
          // Coming back from the summary: the time chosen before is kept if still free.
          if (
            seeded.current &&
            data.slots.some((s) => s.startsAt === seeded.current && s.free)
          )
            setStartsAt(seeded.current);
          seeded.current = null;
        })
        .catch(() => live && setFailed(true));
    }, 0);
    return () => {
      live = false;
      clearTimeout(go);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, typeId, mode, clinicId, practitioner.id]);

  // Dietitian right after the doctor: a preview for the chosen time; stale answers are dropped.
  useEffect(() => {
    if (!withDietitian || !startsAt || !dietTypeId) return;
    let live = true;
    const go = setTimeout(() => {
      setPaired({ state: "loading" });
      apiRequest<NutritionistAfter>("/api/scheduling/nutritionist-after", {
        params: {
          clinic: clinicId,
          practitioner: practitioner.id,
          type: typeId,
          nutritionistType: dietTypeId,
          mode,
          startsAt,
        },
      })
        .then(({ data }) => {
          if (!live) return;
          setPaired(
            data.name && data.startsAt
              ? { state: "ok", name: data.name, startsAt: data.startsAt }
              : { state: "none" },
          );
        })
        .catch(() => live && setPaired({ state: "error" }));
    }, 0);
    return () => {
      live = false;
      clearTimeout(go);
    };
  }, [
    withDietitian,
    startsAt,
    dietTypeId,
    typeId,
    mode,
    clinicId,
    practitioner.id,
  ]);

  const pairedOk =
    !withDietitian || (startsAt !== null && paired.state === "ok");
  const pairedName = paired.state === "ok" ? paired.name : null;
  const pairedAt = paired.state === "ok" ? paired.startsAt : null;
  useEffect(() => {
    onChange(
      day && startsAt && typeId && pairedOk
        ? {
            mode,
            typeId,
            dietitianTypeId: withDietitian ? dietTypeId : null,
            day,
            startsAt,
            paired:
              withDietitian && pairedName && pairedAt
                ? { name: pairedName, startsAt: pairedAt }
                : null,
          }
        : null,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    mode,
    typeId,
    dietTypeId,
    day,
    startsAt,
    pairedOk,
    pairedName,
    pairedAt,
    withDietitian,
  ]);

  const resetTime = () => {
    setStartsAt(null);
    setPaired({ state: "idle" });
  };
  const pickMode = (next: BookMode) => {
    setMode(next);
    setDay(null);
    resetTime();
  };
  const pickType = (id: string) => {
    setTypeId(id);
    setDay(null);
    resetTime();
  };

  return (
    <div className="grid gap-3">
      <h3 className="text-base font-semibold">{t("ADMIN_BOOK_STEP4_TITLE")}</h3>
      {notice ? (
        <p className="text-sm text-destructive" role="alert">
          {notice}
        </p>
      ) : null}
      {types.length === 0 ? (
        <p className="text-sm text-destructive" role="alert">
          {t("ADMIN_BOOK_TYPES_MISSING")}
        </p>
      ) : (
        <>
          <fieldset className="grid gap-2 border-0 p-0">
            <legend className="text-sm font-medium">
              {t("ADMIN_BOOK_MODE_LABEL")}
              <span aria-hidden="true"> *</span>
            </legend>
            <Radio
              checked={mode === "in_person"}
              disabled={!practitioner.inPerson}
              label={t("ADMIN_BOOK_MODE_IN_PERSON")}
              name="book-mode"
              onChange={() => pickMode("in_person")}
            />
            <Radio
              checked={mode === "online"}
              disabled={!onlineOk}
              label={t("ADMIN_BOOK_MODE_ONLINE")}
              name="book-mode"
              onChange={() => pickMode("online")}
            />
          </fieldset>
          {types.length > 1 ? (
            <>
              <label className="grid gap-1 text-sm font-medium">
                {t("ADMIN_BOOK_TYPE_LABEL")}
                <Select
                  onChange={(e) => pickType(e.target.value)}
                  value={typeId}
                >
                  {types.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </Select>
              </label>
              {withDietitian ? (
                <label className="grid gap-1 text-sm font-medium">
                  {t("ADMIN_BOOK_DIETITIAN_TYPE_LABEL")}
                  <Select
                    onChange={(e) => {
                      setDietTypeId(e.target.value);
                      resetTime();
                    }}
                    value={dietTypeId}
                  >
                    {dietTypes.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </Select>
                </label>
              ) : null}
            </>
          ) : null}
          {failed ? (
            <div className="grid justify-items-start gap-2" role="alert">
              <p className="text-sm text-destructive">
                {t("ADMIN_MOVE_LOAD_ERROR")}
              </p>
              <LabelButton
                labelKey="COMMON_BUTTON_TRY_AGAIN"
                onClick={() => void loadDays()}
                variant="outline"
              />
            </div>
          ) : !days ? (
            <div aria-busy="true" className="min-h-16" />
          ) : (
            <>
              <ul
                aria-label={t("ADMIN_MOVE_DAYS_ARIA")}
                className="flex flex-wrap gap-1"
              >
                {days.days.map((d) => (
                  <li key={d.date}>
                    <button
                      aria-label={`${dayName(d.date)} ${Number(d.date.slice(8))}`}
                      aria-pressed={d.date === day}
                      className={cn(
                        "grid min-w-12 justify-items-center rounded-md border px-2 py-1 text-sm disabled:opacity-40",
                        d.date === day
                          ? "bg-primary text-primary-foreground"
                          : "hover:bg-muted",
                      )}
                      disabled={!d.free}
                      onClick={() => {
                        setDay(d.date);
                        resetTime();
                      }}
                      type="button"
                    >
                      <span className="text-xs">{dayName(d.date)}</span>
                      <span>{Number(d.date.slice(8))}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {day ? (
                <div className="grid gap-2">
                  <h4 className="text-sm font-medium">
                    {t("ADMIN_MOVE_AVAILABLE_ON", {
                      day: `${dayName(day)} ${Number(day.slice(8))}`,
                    })}
                  </h4>
                  {!slots ? (
                    <div aria-busy="true" className="min-h-10" />
                  ) : slots.slots.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      {t("ADMIN_MOVE_NO_SLOTS")}
                    </p>
                  ) : (
                    <ul
                      aria-label={t("ADMIN_MOVE_SLOTS_ARIA")}
                      className="flex flex-wrap gap-1"
                    >
                      {slots.slots.map((s) => (
                        <li key={s.startsAt}>
                          <button
                            aria-pressed={startsAt === s.startsAt}
                            className={cn(
                              "rounded-md border px-3 py-1 text-sm disabled:opacity-40",
                              startsAt === s.startsAt
                                ? "bg-primary text-primary-foreground"
                                : "hover:bg-muted",
                            )}
                            disabled={!s.free}
                            onClick={() => {
                              setStartsAt(s.startsAt);
                              setPaired({ state: "idle" });
                            }}
                            type="button"
                          >
                            {clockTime(s.startsAt)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}
            </>
          )}
          {withDietitian && startsAt ? (
            <section className="grid gap-1 rounded-lg border p-3 text-sm">
              <h4 className="font-medium">{t("ADMIN_BOOK_PAIRED_TITLE")}</h4>
              {paired.state === "loading" || paired.state === "idle" ? (
                <div
                  aria-busy="true"
                  aria-label={t("ADMIN_BOOK_PAIRED_LOADING_ARIA")}
                  className="min-h-5"
                  role="status"
                />
              ) : paired.state === "ok" ? (
                <p>
                  {t("ADMIN_BOOK_PAIRED_PREVIEW", {
                    time: clockTime(paired.startsAt),
                    dietitian: paired.name,
                  })}
                </p>
              ) : (
                <p className="text-destructive" role="alert">
                  {paired.state === "none"
                    ? t("ADMIN_BOOK_PAIRED_NONE")
                    : t("ADMIN_BOOK_PAIRED_ERROR")}
                </p>
              )}
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
