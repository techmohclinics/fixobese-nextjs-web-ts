"use client";

import { useCallback, useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import {
  EXERCISE_TRACKINGS,
  EXERCISE_TYPES,
  type ExerciseRow,
} from "@/lib/masters/activity";
import {
  TRACKING_NAME,
  TYPE_NAME,
  safeLink,
  targetParts,
} from "@/lib/trainer/exercise-library";
import Badge from "@/components/ui/badge";
import Dialog from "@/components/ui/dialog";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import Select from "@/components/ui/select";
import Switch from "@/components/ui/switch";
import { SkeletonTable } from "@/components/ui/skeleton-variants";
import TrainerExerciseForm from "@/components/trainer/trainer-exercise-form";

type Loaded = { rows: ExerciseRow[]; options: { bodyParts: string[] } };

/**
 * The exercise library (TRN-012): the ERP's list, searched by name and filtered by body part,
 * type and tracking by the ERP, with a View panel. Read only: a trainer adds exercises
 * (TRN-013) but only an Admin changes or hides one.
 */
export default function TrainerExerciseLibrary({
  canAdd,
  trainerName,
}: {
  canAdd: boolean;
  trainerName: string;
}) {
  const { getUiLabel: t } = useUiLabels();
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [bodyPart, setBodyPart] = useState("");
  const [type, setType] = useState("");
  const [tracking, setTracking] = useState("");
  const [inactive, setInactive] = useState(false);
  const [data, setData] = useState<Loaded | null>(null);
  const [options, setOptions] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<ExerciseRow | null>(null);
  const [adding, setAdding] = useState(false);
  const [names, setNames] = useState<string[]>([]);

  useEffect(() => {
    const wait = setTimeout(() => setSearch(typed.trim()), 300);
    return () => clearTimeout(wait);
  }, [typed]);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const { data: d } = await apiRequest<Loaded>("/api/masters/exercises", {
        params: { search, bodyPart, type, tracking },
      });
      setData(d);
      setOptions(d.options.bodyParts);
    } catch {
      setFailed(true);
    }
  }, [search, bodyPart, type, tracking]);
  useEffect(() => {
    const go = setTimeout(() => void load(), 0);
    return () => clearTimeout(go);
  }, [load]);

  // The names for the duplicate check come from the whole library, not the filtered list.
  useEffect(() => {
    if (!adding) return;
    apiRequest<Loaded>("/api/masters/exercises")
      .then((r) => setNames(r.data.rows.map((x) => x.name)))
      .catch(() => setNames([]));
  }, [adding]);

  const filtered = !!(search || bodyPart || type || tracking);
  const rows = (data?.rows ?? []).filter((r) => inactive || r.active);
  const clear = () => {
    setTyped("");
    setSearch("");
    setBodyPart("");
    setType("");
    setTracking("");
  };
  const target = (e: ExerciseRow) => {
    const p = targetParts(e);
    return p ? t(p.key as never, p.values as never) : t("TRAINER_LIBRARY_NONE");
  };
  const trackingName = (e: ExerciseRow) =>
    e.tracking && TRACKING_NAME[e.tracking]
      ? t(TRACKING_NAME[e.tracking] as never)
      : t("TRAINER_LIBRARY_NONE");
  const typeName = (e: ExerciseRow) =>
    e.type && TYPE_NAME[e.type]
      ? t(TYPE_NAME[e.type] as never)
      : t("TRAINER_LIBRARY_NONE");
  const none = t("TRAINER_LIBRARY_NONE");
  const link = view ? safeLink(view.video) : null;

  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{t("TRAINER_LIBRARY_TITLE")}</h1>
        {canAdd ? (
          <LabelButton
            labelKey="TRAINER_LIBRARY_NEW_BUTTON"
            onClick={() => setAdding(true)}
          />
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          aria-label={t("TRAINER_LIBRARY_SEARCH_ARIA")}
          className="h-11 md:h-10"
          onChange={(e) => setTyped(e.target.value)}
          placeholder={t("TRAINER_LIBRARY_SEARCH_PLACEHOLDER")}
          value={typed}
        />
        <Select
          aria-label={t("TRAINER_LIBRARY_FILTER_BODY_PART")}
          className="h-11 md:h-10"
          onChange={(e) => setBodyPart(e.target.value)}
          value={bodyPart}
        >
          <option value="">
            {t("TRAINER_LIBRARY_FILTER_BODY_PART")}:{" "}
            {t("TRAINER_LIBRARY_FILTER_ALL")}
          </option>
          {options.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </Select>
        <Select
          aria-label={t("TRAINER_LIBRARY_FILTER_TYPE")}
          className="h-11 md:h-10"
          onChange={(e) => setType(e.target.value)}
          value={type}
        >
          <option value="">
            {t("TRAINER_LIBRARY_FILTER_TYPE")}:{" "}
            {t("TRAINER_LIBRARY_FILTER_ALL")}
          </option>
          {EXERCISE_TYPES.map((x) => (
            <option key={x} value={x}>
              {t(TYPE_NAME[x] as never)}
            </option>
          ))}
        </Select>
        <Select
          aria-label={t("TRAINER_LIBRARY_FILTER_TRACKING")}
          className="h-11 md:h-10"
          onChange={(e) => setTracking(e.target.value)}
          value={tracking}
        >
          <option value="">
            {t("TRAINER_LIBRARY_FILTER_TRACKING")}:{" "}
            {t("TRAINER_LIBRARY_FILTER_ALL")}
          </option>
          {EXERCISE_TRACKINGS.map((x) => (
            <option key={x} value={x}>
              {t(TRACKING_NAME[x] as never)}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex min-h-11 items-center gap-2 text-sm md:min-h-8">
          <Switch
            aria-label={t("TRAINER_LIBRARY_FILTER_INCLUDE_INACTIVE")}
            checked={inactive}
            onChange={(e) => setInactive(e.target.checked)}
          />
          {t("TRAINER_LIBRARY_FILTER_INCLUDE_INACTIVE")}
        </label>
        {filtered ? (
          <button
            className="min-h-11 cursor-pointer text-sm text-primary underline md:min-h-8"
            onClick={clear}
            type="button"
          >
            {t("TRAINER_LIBRARY_CLEAR_FILTERS")}
          </button>
        ) : null}
      </div>

      {failed ? (
        <div className="grid justify-items-start gap-3" role="alert">
          <p className="text-sm">{t("TRAINER_LIBRARY_ERROR")}</p>
          <LabelButton
            labelKey="COMMON_BUTTON_TRY_AGAIN"
            onClick={() => void load()}
            variant="outline"
          />
        </div>
      ) : !data ? (
        <SkeletonTable columns={4} />
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t(filtered ? "TRAINER_LIBRARY_NO_MATCH" : "TRAINER_LIBRARY_EMPTY")}
        </p>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  {(
                    [
                      "EXERCISE",
                      "BODY_PART",
                      "TYPE",
                      "TRACKING",
                      "DEFAULT_TARGET",
                      "EQUIPMENT",
                      "SHOWN",
                      "ADDED_BY",
                    ] as const
                  ).map((c) => (
                    <th className="px-2 py-2 font-medium" key={c} scope="col">
                      {t(`TRAINER_LIBRARY_COLUMN_${c}` as never)}
                    </th>
                  ))}
                  <th className="px-2 py-2" scope="col" />
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr className="border-b border-border" key={e.id}>
                    <td className="px-2 py-2 font-medium">
                      {e.name}{" "}
                      {e.active ? null : (
                        <Badge variant="neutral">
                          {t("TRAINER_LIBRARY_INACTIVE_BADGE")}
                        </Badge>
                      )}
                    </td>
                    <td className="px-2 py-2">{e.bodyPart ?? none}</td>
                    <td className="px-2 py-2">{typeName(e)}</td>
                    <td className="px-2 py-2">{trackingName(e)}</td>
                    <td className="px-2 py-2">{target(e)}</td>
                    <td className="px-2 py-2">{e.equipment ?? none}</td>
                    <td className="px-2 py-2">
                      {t(
                        e.shown
                          ? "TRAINER_LIBRARY_SHOWN_YES"
                          : "TRAINER_LIBRARY_SHOWN_NO",
                      )}
                    </td>
                    <td className="px-2 py-2">{e.addedBy || none}</td>
                    <td className="px-2 py-2">
                      <button
                        aria-label={t("TRAINER_LIBRARY_VIEW_ARIA", {
                          exercise: e.name,
                        })}
                        className="min-h-8 cursor-pointer text-primary underline"
                        onClick={() => setView(e)}
                        type="button"
                      >
                        {t("TRAINER_LIBRARY_VIEW_BUTTON")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="grid gap-2 md:hidden">
            {rows.map((e) => (
              <li
                className="grid gap-1 rounded-md border border-border p-3 text-sm"
                key={e.id}
              >
                <span className="font-medium">
                  {e.name}{" "}
                  {e.active ? null : (
                    <Badge variant="neutral">
                      {t("TRAINER_LIBRARY_INACTIVE_BADGE")}
                    </Badge>
                  )}
                </span>
                <span className="text-muted-foreground">
                  {[e.bodyPart, typeName(e), trackingName(e)]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                <span>{target(e)}</span>
                <button
                  aria-label={t("TRAINER_LIBRARY_VIEW_ARIA", {
                    exercise: e.name,
                  })}
                  className="min-h-11 w-fit cursor-pointer text-primary underline"
                  onClick={() => setView(e)}
                  type="button"
                >
                  {t("TRAINER_LIBRARY_VIEW_BUTTON")}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {view ? (
        <Dialog
          onOpenChange={(o) => !o && setView(null)}
          open
          title={t("TRAINER_LIBRARY_VIEW_TITLE", { exercise: view.name })}
        >
          <div className="grid gap-3 text-sm">
            {view.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- a signed link that expires; not optimised
              <img
                alt={t("TRAINER_LIBRARY_IMAGE_ALT", { exercise: view.name })}
                className="max-h-64 w-full rounded-md object-contain"
                src={view.image}
              />
            ) : null}
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
              <dt className="text-muted-foreground">
                {t("TRAINER_LIBRARY_COLUMN_BODY_PART")}
              </dt>
              <dd>{view.bodyPart ?? none}</dd>
              <dt className="text-muted-foreground">
                {t("TRAINER_LIBRARY_COLUMN_TYPE")}
              </dt>
              <dd>{typeName(view)}</dd>
              <dt className="text-muted-foreground">
                {t("TRAINER_LIBRARY_COLUMN_TRACKING")}
              </dt>
              <dd>{trackingName(view)}</dd>
              <dt className="text-muted-foreground">
                {t("TRAINER_LIBRARY_COLUMN_DEFAULT_TARGET")}
              </dt>
              <dd>{target(view)}</dd>
              <dt className="text-muted-foreground">
                {t("TRAINER_LIBRARY_COLUMN_EQUIPMENT")}
              </dt>
              <dd>{view.equipment ?? none}</dd>
            </dl>
            <div>
              <p className="font-medium">
                {t("TRAINER_LIBRARY_DESCRIPTION_LABEL")}
              </p>
              <p className="text-muted-foreground">
                {view.description || t("TRAINER_LIBRARY_DESCRIPTION_EMPTY")}
              </p>
            </div>
            <div>
              {link ? (
                <a
                  className="text-primary underline"
                  href={link}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {t("TRAINER_LIBRARY_DEMO_LINK")}
                </a>
              ) : view.video ? (
                <span>{view.video}</span>
              ) : (
                <span className="text-muted-foreground">
                  {t("TRAINER_LIBRARY_DEMO_EMPTY")}
                </span>
              )}
            </div>
          </div>
        </Dialog>
      ) : null}
      {adding ? (
        <TrainerExerciseForm
          bodyParts={options}
          existingNames={names}
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            void load();
          }}
          trainerName={trainerName}
        />
      ) : null}
    </div>
  );
}
