"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { formatClinicDateTime } from "@/lib/patient/datetime";
import { formatFlagDay } from "@/lib/wellbeing/flags";
import type { Builder, Plan, PlanList } from "@/lib/diet-plans/types";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import LabelButton from "@/components/ui/label-button";
import SegmentedControl from "@/components/ui/segmented-control";
import PlanView from "./plan-view";

const longDay = (d: string) => `${formatFlagDay(d)} ${d.slice(0, 4)}`;

type Shown = "draft" | "published" | { version: string };

/**
 * One patient's diet plan (DIE-019, DIE-020, read only for now): the header with plan name,
 * start date and status, today's targets with a link to edit them, the draft or the newest
 * published version, and the list of published versions with a way to open an old one.
 * Building, saving and publishing come with the builder tasks.
 */
export default function DietPlanScreen({ patientId }: { patientId: string }) {
  const { getUiLabel } = useUiLabels();
  const [builder, setBuilder] = useState<Builder | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [error, setError] = useState<"not_available" | "failed" | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const [old, setOld] = useState<Plan | null>(null);
  const [oldError, setOldError] = useState(false);
  const ticket = useRef(0);

  const load = useCallback(async () => {
    const mine = ++ticket.current;
    setError(null);
    try {
      const { data } = await apiRequest<Builder>(
        `/api/diet-plans/${encodeURIComponent(patientId)}`,
      );
      if (mine !== ticket.current) return;
      setBuilder(data);
      setShown(data.draft ? "draft" : "published");
    } catch (e) {
      if (mine !== ticket.current) return;
      setFailure(e);
      setError(
        (e as { code?: string }).code === "not_found"
          ? "not_available"
          : "failed",
      );
    }
  }, [patientId]);

  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);

  // The name comes from the list (its search matches the ID); the plan call has none.
  useEffect(() => {
    const start = setTimeout(async () => {
      try {
        const { data } = await apiRequest<PlanList>("/api/diet-plans", {
          params: { status: "all", search: patientId, page: 1, pageSize: 5 },
        });
        setName(
          data.rows.find((r) => r.patientId === patientId)?.patientName ?? null,
        );
      } catch {
        setName(null);
      }
    }, 0);
    return () => clearTimeout(start);
  }, [patientId]);

  const openVersion = async (id: string) => {
    setOldError(false);
    setOld(null);
    setShown({ version: id });
    try {
      const { data } = await apiRequest<Plan>(
        `/api/diet-plans/${encodeURIComponent(patientId)}/versions/${encodeURIComponent(id)}`,
      );
      setOld(data);
    } catch {
      setOldError(true);
    }
  };

  const plan: Plan | null =
    !builder || !shown
      ? null
      : shown === "draft"
        ? builder.draft
        : shown === "published"
          ? builder.published
          : old;
  const targets = builder?.targets ?? null;

  const statusLine = (p: Plan) =>
    p.status === "Draft"
      ? p.savedBy
        ? getUiLabel("DIET_PLAN_STATUS_DRAFT_LINE_BY", {
            when: formatClinicDateTime(p.savedAt),
            name: p.savedBy,
          })
        : getUiLabel("DIET_PLAN_STATUS_DRAFT_LINE", {
            when: formatClinicDateTime(p.savedAt),
          })
      : p.status === "Replaced"
        ? getUiLabel("DIET_PLAN_STATUS_REPLACED_LINE", {
            version: p.version ?? 0,
            when: formatClinicDateTime(p.publishedAt ?? p.savedAt),
          })
        : p.publishedBy
          ? getUiLabel("DIET_PLAN_STATUS_PUBLISHED_LINE_BY", {
              version: p.version ?? 0,
              when: formatClinicDateTime(p.publishedAt ?? p.savedAt),
              name: p.publishedBy,
            })
          : getUiLabel("DIET_PLAN_STATUS_PUBLISHED_LINE", {
              version: p.version ?? 0,
              when: formatClinicDateTime(p.publishedAt ?? p.savedAt),
            });

  return (
    <div className="grid gap-4">
      <Link className="text-sm text-primary hover:underline" href="/diet-plans">
        {getUiLabel("DIET_PLAN_BACK")}
      </Link>
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">
          {getUiLabel("DIET_PLAN_BREADCRUMB")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {getUiLabel("DIET_PLAN_SUBTITLE", { patient: name ?? patientId })}
        </p>
      </header>
      {error ? (
        <div className="grid justify-items-start gap-2" role="alert">
          <p className="text-sm text-destructive">
            {error === "not_available"
              ? getUiLabel("DIET_MACRO_NOT_AVAILABLE")
              : getUiLabel(errorToLabelKey(failure))}
          </p>
          {error === "failed" ? (
            <LabelButton
              labelKey="COMMON_BUTTON_TRY_AGAIN"
              onClick={() => void load()}
              variant="outline"
            />
          ) : null}
        </div>
      ) : null}
      {builder && !builder.hadConsult ? (
        <p className="text-sm text-destructive" role="alert">
          {getUiLabel("DIET_MACRO_NO_CONSULT")}
        </p>
      ) : null}
      {builder ? (
        <>
          <Card className="grid gap-2 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">
                {getUiLabel("DIET_PLAN_TARGETS_TITLE")}
              </h2>
              <Link
                className="inline-flex min-h-8 items-center rounded-full border border-primary px-3 text-sm text-primary hover:border-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                href={`/macro-targets?patient=${encodeURIComponent(patientId)}`}
              >
                {getUiLabel("DIET_PLAN_EDIT_TARGETS")}
              </Link>
            </div>
            <p className="text-sm">
              {targets
                ? getUiLabel("DIET_PLAN_TARGETS_LINE", {
                    calories: targets.calories,
                    protein: targets.protein,
                    carbs: targets.carbs,
                    fat: targets.fat,
                    fibre: targets.fibre,
                  })
                : getUiLabel("DIET_PLAN_TARGETS_NONE")}
            </p>
          </Card>
          {builder.draft && builder.published ? (
            <SegmentedControl
              ariaLabel={getUiLabel("DIET_PLAN_SHOWN_ARIA")}
              onChange={(v) => setShown(v)}
              options={[
                { value: "draft", label: getUiLabel("DIET_PLAN_SHOWN_DRAFT") },
                {
                  value: "published",
                  label: getUiLabel("DIET_PLAN_SHOWN_PUBLISHED"),
                },
              ]}
              value={typeof shown === "string" ? shown : "published"}
            />
          ) : null}
          {oldError ? (
            <p className="text-sm text-destructive" role="alert">
              {getUiLabel("DIET_PLAN_VERSION_LOAD_ERROR")}
            </p>
          ) : null}
          {plan ? (
            <>
              <Card className="grid gap-1 p-4 text-sm">
                <div>
                  <span className="text-muted-foreground">
                    {getUiLabel("DIET_PLAN_NAME_LABEL")}:{" "}
                  </span>
                  {plan.name ?? getUiLabel("DIET_PLAN_NAME_NONE")}
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {getUiLabel("DIET_PLAN_START_LABEL")}:{" "}
                  </span>
                  {longDay(plan.startDate)}
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {getUiLabel("DIET_PLAN_STATUS_LABEL")}:{" "}
                  </span>
                  {statusLine(plan)}
                </div>
              </Card>
              <PlanView key={plan.id} plan={plan} targets={targets} />
            </>
          ) : shown && typeof shown === "object" ? null : (
            <p className="text-sm text-muted-foreground">
              {getUiLabel("DIET_PLAN_NO_PLAN")}
            </p>
          )}
          {builder.versions.length > 0 ? (
            <Card className="grid gap-2 p-4">
              <h2 className="text-lg font-semibold">
                {getUiLabel("DIET_PLAN_VERSIONS_TITLE")}
              </h2>
              <ul className="grid gap-2 text-sm">
                {builder.versions.map((v) => (
                  <li className="flex flex-wrap items-center gap-2" key={v.id}>
                    <span>
                      {v.publishedBy
                        ? getUiLabel("DIET_PLAN_VERSION_LINE_BY", {
                            version: v.version,
                            start: longDay(v.startDate),
                            when: formatClinicDateTime(v.publishedAt),
                            name: v.publishedBy,
                          })
                        : getUiLabel("DIET_PLAN_VERSION_LINE", {
                            version: v.version,
                            start: longDay(v.startDate),
                            when: formatClinicDateTime(v.publishedAt),
                          })}
                    </span>
                    {v.live ? (
                      <Badge variant="success">
                        {getUiLabel("DIET_PLAN_VERSION_LIVE")}
                      </Badge>
                    ) : null}
                    <LabelButton
                      aria-label={getUiLabel("DIET_PLAN_VERSION_VIEW_ARIA", {
                        version: v.version,
                      })}
                      labelKey="DIET_PLAN_VERSION_VIEW"
                      onClick={() => void openVersion(v.id)}
                      type="button"
                      variant="outline"
                    />
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
