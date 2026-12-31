"use client";

import Link from "@/components/ui/app-link";
import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import {
  REFERRALS,
  type Referral,
  type ReferralCard,
  type ReferralCards,
  type SavedReferral,
} from "@/lib/referrals";
import type { PlainUiLabelKey } from "@/types";
import { useToast } from "@/providers/toast-provider";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import Checkbox from "@/components/ui/checkbox";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";
import Input from "@/components/ui/input";
import Skeleton from "@/components/ui/skeleton";

const PAGE_SIZE = 20;
const LABEL: Record<Referral, PlainUiLabelKey> = {
  dietitian: "ENDO_REFERRALS_DIETITIAN",
  trainer: "ENDO_REFERRALS_TRAINER",
};
const BAND: Record<string, PlainUiLabelKey> = {
  minimal: "PATIENT_BAND_MINIMAL_BADGE",
  low: "PATIENT_BAND_LOW_BADGE",
  moderate: "PATIENT_BAND_MODERATE_BADGE",
  high: "PATIENT_BAND_HIGH_BADGE",
  "very high": "PATIENT_BAND_VERY_HIGH_BADGE",
};

function Referrals({
  card,
  onSaved,
}: {
  card: ReferralCard;
  onSaved: (saved: SavedReferral) => void;
}) {
  const { getUiLabel: t } = useUiLabels();
  const { toast } = useToast();
  const [chosen, setChosen] = useState<Referral[]>(card.referTo);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const inFlight = useRef(false);

  const send = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setFailure(null);
    try {
      const { data } = await apiRequest<SavedReferral>("/api/referrals", {
        method: "POST",
        body: { patient: card.patientId, referTo: chosen },
      });
      setChosen(data.referTo);
      onSaved(data);
      toast({
        message: t("ENDO_REFERRALS_SAVED_TOAST", { patient: card.patientName }),
        tone: "success",
      });
    } catch (error) {
      setFailure(t(errorToLabelKey(error)));
    } finally {
      inFlight.current = false;
      setBusy(false);
      setAsking(false);
    }
  };
  const save = () => {
    // Taking every referral away is asked first.
    if (!chosen.length && card.referTo.length) setAsking(true);
    else void send();
  };

  const { onboarding: o } = card;
  const status =
    o.status === "Onboarding complete"
      ? t("PATIENT_ONBOARDING_COMPLETE_BADGE")
      : o.status === "Pending clinic"
        ? t("PATIENT_ONBOARDING_PENDING_CLINIC_BADGE")
        : o.status === "Skipped by patient"
          ? t("PATIENT_ONBOARDING_SKIPPED_BADGE")
          : t("PATIENT_ONBOARDING_AWAITING_PATIENT_BADGE", {
              done: o.sectionsDone,
            });
  const band = card.band ? BAND[card.band.toLowerCase()] : undefined;
  return (
    <Card className="grid gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          className="font-medium underline-offset-2 hover:underline"
          href={`/patients/${encodeURIComponent(card.patientId)}`}
        >
          {card.patientName}
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">
            {card.score === null
              ? t("ENDO_REFERRALS_SCORE_NONE")
              : t("ENDO_REFERRALS_SCORE", {
                  score: card.score,
                  band: band ? t(band) : (card.band ?? ""),
                })}
          </span>
          <Badge variant="neutral">{status}</Badge>
        </div>
      </div>
      {card.domains.length ? (
        <p className="text-sm text-muted-foreground">
          <span className="font-medium">
            {t("ENDO_REFERRALS_HIGHEST_DOMAINS")}:{" "}
          </span>
          {card.domains
            .map((d) =>
              t("ENDO_REFERRALS_DOMAIN_VALUE", {
                domain: d.label,
                percent: d.percent,
              }),
            )
            .join(" · ")}
        </p>
      ) : null}
      <fieldset className="flex flex-wrap items-center gap-4 border-0 p-0">
        <legend className="mb-1 text-sm font-medium">
          {t("ENDO_REFERRALS_REFER_TO")}
        </legend>
        {REFERRALS.map((r) => (
          <Checkbox
            checked={chosen.includes(r)}
            disabled={busy}
            key={r}
            label={t(LABEL[r])}
            onChange={(e) =>
              setChosen(
                e.target.checked
                  ? [...chosen, r]
                  : chosen.filter((x) => x !== r),
              )
            }
          />
        ))}
      </fieldset>
      {failure ? (
        <p className="text-sm text-destructive" role="alert">
          {failure}
        </p>
      ) : null}
      <div>
        <LabelButton
          aria-label={`${t("ENDO_REFERRALS_SAVE_BUTTON")} ${card.patientName}`}
          disabled={busy}
          isLoading={busy}
          labelKey="ENDO_REFERRALS_SAVE_BUTTON"
          onClick={save}
          type="button"
        />
      </div>
      {asking ? (
        <Dialog
          footer={
            <>
              <LabelButton
                disabled={busy}
                labelKey="COMMON_BUTTON_CANCEL"
                onClick={() => setAsking(false)}
                type="button"
                variant="outline"
              />
              <LabelButton
                disabled={busy}
                isLoading={busy}
                labelKey="COMMON_BUTTON_CONFIRM"
                onClick={() => void send()}
                type="button"
              />
            </>
          }
          onOpenChange={(open) => {
            if (!open && !busy) setAsking(false);
          }}
          open
          title={t("ENDO_REFERRALS_CLEAR_CONFIRM", {
            patient: card.patientName,
          })}
        >
          <p className="text-sm text-muted-foreground">
            {t("ENDO_REFERRALS_CLEAR_NOTE")}
          </p>
        </Dialog>
      ) : null}
    </Card>
  );
}

/** Referrals (END-027): a card per patient with the OASIS score, top domains and Refer to. */
export default function ReferralCardsScreen() {
  const { getUiLabel: t } = useUiLabels();
  const [data, setData] = useState<ReferralCards | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [activeOnly, setActiveOnly] = useState(false);

  // Searching waits for a short pause in typing and starts again from page 1.
  useEffect(() => {
    const wait = setTimeout(() => {
      setSearch(typed.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(wait);
  }, [typed]);

  const load = useCallback(
    async (p: number) => {
      setLoading(true);
      try {
        const { data: result } = await apiRequest<ReferralCards>(
          "/api/referrals",
          {
            params: {
              page: p,
              pageSize: PAGE_SIZE,
              ...(search ? { search } : {}),
              ...(activeOnly ? { activeOnly: "true" } : {}),
            },
          },
        );
        setData(result);
        setError(null);
      } catch (failure) {
        setData(null);
        setError(failure);
      } finally {
        setLoading(false);
      }
    },
    [search, activeOnly],
  );
  useEffect(() => {
    const go = setTimeout(() => void load(page), 0);
    return () => clearTimeout(go);
  }, [load, page]);

  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">{t("ENDO_REFERRALS_TITLE")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("ENDO_REFERRALS_SUBTITLE")}
        </p>
      </header>
      <div className="flex flex-wrap items-center gap-4">
        <Input
          aria-label={t("COMMON_SEARCH_ARIA")}
          className="max-w-sm"
          onChange={(e) => setTyped(e.target.value)}
          placeholder={t("COMMON_SEARCH_PLACEHOLDER")}
          type="search"
          value={typed}
        />
        <Checkbox
          checked={activeOnly}
          label={t("ENDO_REFERRALS_ACTIVE_ONLY_LABEL")}
          onChange={(e) => {
            setActiveOnly(e.target.checked);
            setPage(1);
          }}
        />
      </div>
      {error ? (
        <Card className="grid gap-2 p-4" role="alert">
          <p className="text-sm">{t(errorToLabelKey(error))}</p>
          <div>
            <LabelButton
              labelKey="COMMON_BUTTON_TRY_AGAIN"
              onClick={() => void load(page)}
              variant="outline"
            />
          </div>
        </Card>
      ) : loading && !data ? (
        <Skeleton className="h-32 w-full" />
      ) : data && !data.cards.length ? (
        <p className="text-sm text-muted-foreground">
          {t("ENDO_REFERRALS_EMPTY")}
        </p>
      ) : (
        data?.cards.map((c) => (
          <Referrals
            card={c}
            key={c.patientId}
            onSaved={(saved) =>
              setData((d) =>
                d
                  ? {
                      ...d,
                      cards: d.cards.map((x) =>
                        x.patientId === saved.patientId
                          ? { ...x, referTo: saved.referTo }
                          : x,
                      ),
                    }
                  : d,
              )
            }
          />
        ))
      )}
      {data && pages > 1 ? (
        <div className="flex items-center gap-3 text-sm">
          <LabelButton
            disabled={page <= 1 || loading}
            labelKey="COMMON_PAGER_PREVIOUS"
            onClick={() => setPage(page - 1)}
            variant="outline"
          />
          <span>
            {page} / {pages}
          </span>
          <LabelButton
            disabled={page >= pages || loading}
            labelKey="COMMON_PAGER_NEXT"
            onClick={() => setPage(page + 1)}
            variant="outline"
          />
        </div>
      ) : null}
    </div>
  );
}
