"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "@/components/ui/app-link";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import {
  formatFlagDay,
  type FlagList,
  type FlagRow,
} from "@/lib/wellbeing/flags";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";

const REFRESH_MS = 60_000;
const PAGE_SIZE = 20;

const HUNGER = {
  UP: "ENDO_FLAGS_HUNGER_UP",
  DOWN: "ENDO_FLAGS_HUNGER_DOWN",
} as const;
const MOOD = {
  GOOD: "ENDO_FLAGS_MOOD_GOOD",
  OKAY: "ENDO_FLAGS_MOOD_OKAY",
  BAD: "ENDO_FLAGS_MOOD_BAD",
} as const;

type Props = {
  /** The person may mark a flag actioned (`wellbeing_flag.action`); otherwise the button is not drawn. */
  canAction: boolean;
  /** Where Review goes; `{id}` is the patient id. */
  openTemplate: string;
};

/**
 * Wellbeing flags (END-025, END-026): the open red flags of the patients this person
 * reaches, newest first, with Review and Mark Actioned. The list refreshes every minute
 * and when the tab is focused; a row leaves only after the server confirms.
 */
export default function WellbeingFlagsList({ canAction, openTemplate }: Props) {
  const { getUiLabel } = useUiLabels();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<FlagList | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [asking, setAsking] = useState<FlagRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const { data: list } = await apiRequest<FlagList>(
        "/api/wellbeing-flags",
        {
          params: { page, pageSize: PAGE_SIZE },
        },
      );
      setData(list);
      setError(null);
    } catch (failure) {
      setError(failure);
    }
  }, [page]);

  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    const refresh = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, REFRESH_MS);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      clearTimeout(start);
      clearInterval(refresh);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  const entryText = (entry: FlagRow["entries"][number]) =>
    entry.days > 0
      ? getUiLabel("ENDO_FLAGS_ENTRY_TEXT", {
          effect: entry.reason,
          duration:
            entry.days === 1
              ? getUiLabel("ENDO_FLAGS_DURATION_ONE_DAY")
              : getUiLabel("ENDO_FLAGS_DURATION_DAYS", { n: entry.days }),
        })
      : entry.reason;

  const gone = (id: string) =>
    setData((current) =>
      current
        ? {
            ...current,
            total: Math.max(0, current.total - 1),
            rows: current.rows.filter((r) => r.id !== id),
          }
        : current,
    );

  const confirmAction = async () => {
    if (!asking || busy) return;
    const row = asking;
    setBusy(true);
    setMessage(null);
    try {
      await apiRequest("/api/wellbeing-flags/action", {
        method: "POST",
        body: { flag: row.id },
      });
      gone(row.id);
      setAsking(null);
    } catch (failure) {
      if ((failure as { code?: string }).code === "already_actioned") {
        // Someone else got there first: the flag is closed either way.
        gone(row.id);
        setAsking(null);
        setMessage(getUiLabel("ENDO_FLAGS_ALREADY_ACTIONED_ERROR"));
      } else {
        setAsking(null);
        setMessage(getUiLabel(errorToLabelKey(failure)));
      }
    } finally {
      setBusy(false);
    }
  };

  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">
          {getUiLabel("ENDO_FLAGS_TITLE")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {getUiLabel("ENDO_FLAGS_SUBTITLE")}
        </p>
      </header>
      {message ? (
        <p className="text-sm text-destructive" role="alert">
          {message}
        </p>
      ) : null}
      {error && !data ? (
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
      ) : null}
      {data ? (
        <Card className="grid gap-3 p-4">
          {data.rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {getUiLabel("ENDO_FLAGS_EMPTY")}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">
                  {getUiLabel("ENDO_FLAGS_TITLE")}
                </caption>
                <thead>
                  <tr className="text-left text-muted-foreground">
                    {(
                      [
                        "ENDO_FLAGS_COLUMN_PATIENT",
                        "ENDO_FLAGS_COLUMN_ENTRY",
                        "ENDO_FLAGS_COLUMN_HUNGER_MOOD",
                        "ENDO_FLAGS_COLUMN_SINCE",
                        "ENDO_FLAGS_COLUMN_MEDICATION",
                      ] as const
                    ).map((key) => (
                      <th className="py-1 pr-3 font-medium" key={key}>
                        {getUiLabel(key)}
                      </th>
                    ))}
                    <th className="py-1 font-medium">
                      <span className="sr-only">
                        {getUiLabel("ENDO_FLAGS_COLUMN_ACTIONS")}
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row) => (
                    <tr className="border-t align-top" key={row.id}>
                      <td className="py-2 pr-3">
                        <div className="font-medium">{row.patientName}</div>
                        {row.clinic ? (
                          <div className="text-xs text-muted-foreground">
                            {row.clinic}
                          </div>
                        ) : null}
                        {row.escalated ? (
                          <Badge variant="warning">
                            {getUiLabel("ENDO_FLAGS_ESCALATED_BADGE")}
                          </Badge>
                        ) : null}
                      </td>
                      <td className="py-2 pr-3">
                        <div className="flex flex-wrap gap-1">
                          {row.entries.map((entry) => (
                            <Badge key={entry.reason} variant="destructive">
                              {entryText(entry)}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="py-2 pr-3">
                        <div>
                          {getUiLabel("ENDO_FLAGS_HUNGER_LABEL")}:{" "}
                          {row.hunger
                            ? getUiLabel(HUNGER[row.hunger])
                            : getUiLabel("PATIENT_VALUE_NONE_LABEL")}
                        </div>
                        <div>
                          {getUiLabel("ENDO_FLAGS_MOOD_LABEL")}:{" "}
                          {row.mood
                            ? getUiLabel(MOOD[row.mood])
                            : getUiLabel("PATIENT_VALUE_NONE_LABEL")}
                        </div>
                      </td>
                      <td className="py-2 pr-3">{formatFlagDay(row.since)}</td>
                      <td className="py-2 pr-3">
                        {row.medicines.length === 0
                          ? getUiLabel("PATIENT_VALUE_NONE_LABEL")
                          : row.medicines.map((m) => (
                              <div key={`${m.name}-${m.dose}`}>
                                {m.name} {m.dose}
                              </div>
                            ))}
                      </td>
                      <td className="py-2">
                        <div className="flex flex-wrap gap-2">
                          <Link
                            aria-label={getUiLabel("ENDO_FLAGS_REVIEW_ARIA", {
                              patient: row.patientName,
                            })}
                            className="inline-flex min-h-8 items-center rounded-full border border-primary px-3 text-sm text-primary hover:border-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            href={openTemplate.replace(
                              "{id}",
                              encodeURIComponent(row.patientId),
                            )}
                          >
                            {getUiLabel("ENDO_FLAGS_REVIEW_BUTTON")}
                          </Link>
                          {canAction ? (
                            <LabelButton
                              aria-label={getUiLabel("ENDO_FLAGS_ACTION_ARIA", {
                                patient: row.patientName,
                              })}
                              labelKey="ENDO_FLAGS_ACTION_BUTTON"
                              onClick={() => setAsking(row)}
                            />
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {pages > 1 ? (
            <div className="flex items-center gap-3">
              <LabelButton
                disabled={page <= 1}
                labelKey="COMMON_PAGER_PREVIOUS"
                onClick={() => setPage(page - 1)}
                variant="outline"
              />
              <span className="text-sm">
                {page} / {pages}
              </span>
              <LabelButton
                disabled={page >= pages}
                labelKey="COMMON_PAGER_NEXT"
                onClick={() => setPage(page + 1)}
                variant="outline"
              />
            </div>
          ) : null}
        </Card>
      ) : null}
      <Dialog
        description={
          asking
            ? getUiLabel("ENDO_FLAGS_ACTION_CONFIRM", {
                patient: asking.patientName,
              })
            : ""
        }
        footer={
          <div className="flex gap-2">
            <LabelButton
              labelKey="COMMON_BUTTON_CANCEL"
              onClick={() => setAsking(null)}
              variant="outline"
            />
            <LabelButton
              isLoading={busy}
              labelKey="COMMON_BUTTON_CONFIRM"
              onClick={() => void confirmAction()}
            />
          </div>
        }
        onOpenChange={(next) => {
          if (!next && !busy) setAsking(null);
        }}
        open={asking !== null}
        role="alertdialog"
        title={getUiLabel("ENDO_FLAGS_ACTION_BUTTON")}
      >
        <span />
      </Dialog>
    </div>
  );
}
