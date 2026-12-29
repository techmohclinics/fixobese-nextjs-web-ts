"use client";

import Link from "@/components/ui/app-link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { useToast } from "@/providers/toast-provider";
import { formatClinicDateTime } from "@/lib/patient/datetime";
import { formatFlagDay } from "@/lib/wellbeing/flags";
import type { Builder, Plan, PlanList } from "@/lib/diet-plans/types";
import type { Slot } from "@/lib/diet-plans/edit";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import Dialog from "@/components/ui/dialog";
import LabelButton from "@/components/ui/label-button";
import SegmentedControl from "@/components/ui/segmented-control";
import CopyDialog from "./copy-dialog";
import PlanEditor from "./plan-editor";
import PlanView from "./plan-view";

const longDay = (d: string) => `${formatFlagDay(d)} ${d.slice(0, 4)}`;

type Shown = "draft" | "published" | { version: string };

/**
 * One patient's diet plan (DIE-019, DIE-020, read only for now): the header with plan name,
 * start date and status, today's targets with a link to edit them, the draft or the newest
 * published version, and the list of published versions with a way to open an old one.
 * Building, saving and publishing come with the builder tasks.
 */
export default function DietPlanScreen({
  patientId,
  canEdit = false,
  canPublish = false,
}: {
  patientId: string;
  /** The person holds `diet_plan.edit` (the Dietitian). */
  canEdit?: boolean;
  /** The person holds `diet_plan.publish` (the Dietitian). */
  canPublish?: boolean;
}) {
  const { toast } = useToast();
  const [copying, setCopying] = useState<"day" | "meal" | null>(null);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishKey, setPublishKey] = useState(() => crypto.randomUUID());
  const { getUiLabel } = useUiLabels();
  const router = useRouter();
  const [editing, setEditing] = useState<{ slots: Slot[] } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [leaving, setLeaving] = useState<"cancel" | "back" | null>(null);
  const [slotsError, setSlotsError] = useState(false);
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

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /** Start editing. With no draft or published plan there are no meal slots in the plan, so the day's food log gives them. */
  const startEdit = async () => {
    setSlotsError(false);
    if (builder?.draft || builder?.published) {
      setEditing({ slots: [] });
      return;
    }
    try {
      const { data } = await apiRequest<{
        day: { meals: { key: string; name: string; target: number | null }[] };
      }>(`/api/patients/${encodeURIComponent(patientId)}/food-log`);
      setEditing({
        slots: data.day.meals.map((m) => ({
          key: m.key,
          name: m.name,
          target: m.target,
        })),
      });
    } catch {
      setSlotsError(true);
    }
  };

  const publish = async () => {
    if (publishing) return;
    setPublishing(true);
    setPublishError(null);
    try {
      const { data } = await apiRequest<Builder>(
        `/api/diet-plans/${encodeURIComponent(patientId)}/publish`,
        { method: "POST", headers: { "Idempotency-Key": publishKey } },
      );
      toast({
        message: getUiLabel("DIET_PLAN_PUBLISHED_TOAST"),
        tone: "success",
      });
      setBuilder(data);
      setShown("published");
      setConfirmPublish(false);
      setPublishKey(crypto.randomUUID());
    } catch (failure) {
      const code = (failure as { code?: string }).code;
      // A refusal means nothing was published, so the next try is a new request.
      if (code && code !== "network_error") setPublishKey(crypto.randomUUID());
      setPublishError(
        getUiLabel(
          code === "validation_error" || code === "VALIDATION_ERROR"
            ? "DIET_PLAN_PUBLISH_ERROR"
            : errorToLabelKey(failure),
        ),
      );
    } finally {
      setPublishing(false);
    }
  };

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
      <Link
        className="text-sm text-primary hover:underline"
        href="/diet-plans"
        onClick={(e) => {
          if (dirty) {
            e.preventDefault();
            setLeaving("back");
          }
        }}
      >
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
          {canEdit && builder.hadConsult && !editing ? (
            <div className="flex flex-wrap items-center gap-3">
              <LabelButton
                labelKey={
                  builder.draft || builder.published
                    ? "DIET_PLAN_EDIT_BUTTON"
                    : "DIET_PLAN_CREATE_BUTTON"
                }
                onClick={() => void startEdit()}
                type="button"
              />
              {slotsError ? (
                <span className="text-sm text-destructive" role="alert">
                  {getUiLabel("DIET_PLAN_SLOTS_ERROR")}
                </span>
              ) : null}
            </div>
          ) : null}
          {builder.draft && !editing && (canEdit || canPublish) ? (
            <div className="flex flex-wrap items-center gap-3">
              {canEdit && !builder.draft.sameEveryDay ? (
                <LabelButton
                  labelKey="DIET_PLAN_COPY_DAY_BUTTON"
                  onClick={() => setCopying("day")}
                  type="button"
                  variant="outline"
                />
              ) : null}
              {canEdit ? (
                <LabelButton
                  labelKey="DIET_PLAN_COPY_MEAL_BUTTON"
                  onClick={() => setCopying("meal")}
                  type="button"
                  variant="outline"
                />
              ) : null}
              {canPublish && builder.hadConsult ? (
                <LabelButton
                  disabled={!builder.targets}
                  labelKey="DIET_PLAN_PUBLISH_BUTTON"
                  onClick={() => {
                    setPublishError(null);
                    setConfirmPublish(true);
                  }}
                  type="button"
                />
              ) : null}
              {canPublish && !builder.targets ? (
                <span className="text-sm text-muted-foreground">
                  {getUiLabel("DIET_PLAN_PUBLISH_NO_TARGETS")}
                </span>
              ) : null}
            </div>
          ) : null}
          {editing ? (
            <PlanEditor
              onCancel={() => (dirty ? setLeaving("cancel") : setEditing(null))}
              onDirty={setDirty}
              onSaved={(next) => {
                setBuilder(next);
                setShown(next.draft ? "draft" : "published");
                setEditing(null);
                setDirty(false);
              }}
              patientId={patientId}
              plan={builder.draft ?? builder.published}
              slots={editing.slots}
              targets={targets}
            />
          ) : (
            <>
              {builder.draft && builder.published ? (
                <SegmentedControl
                  ariaLabel={getUiLabel("DIET_PLAN_SHOWN_ARIA")}
                  onChange={(v) => setShown(v)}
                  options={[
                    {
                      value: "draft",
                      label: getUiLabel("DIET_PLAN_SHOWN_DRAFT"),
                    },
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
                      <li
                        className="flex flex-wrap items-center gap-2"
                        key={v.id}
                      >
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
                          aria-label={getUiLabel(
                            "DIET_PLAN_VERSION_VIEW_ARIA",
                            {
                              version: v.version,
                            },
                          )}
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
          )}
        </>
      ) : null}
      {copying && builder?.draft ? (
        <CopyDialog
          draft={builder.draft}
          mode={copying}
          onClose={() => setCopying(null)}
          onDone={(next) => {
            setBuilder(next);
            setShown("draft");
            setCopying(null);
          }}
          patientId={patientId}
        />
      ) : null}
      <Dialog
        footer={
          <div className="flex gap-2">
            <LabelButton
              labelKey="COMMON_BUTTON_CANCEL"
              onClick={() => setConfirmPublish(false)}
              variant="outline"
            />
            <LabelButton
              disabled={publishing}
              isLoading={publishing}
              labelKey="DIET_PLAN_PUBLISH_CONFIRM"
              onClick={() => void publish()}
            />
          </div>
        }
        onOpenChange={(open) => {
          if (!open) setConfirmPublish(false);
        }}
        open={confirmPublish}
        title={getUiLabel("DIET_PLAN_PUBLISH_TITLE")}
      >
        <p className="text-sm">
          {getUiLabel("DIET_PLAN_PUBLISH_BODY", {
            date: builder?.draft ? longDay(builder.draft.startDate) : "",
          })}
        </p>
        {publishError ? (
          <p className="mt-2 text-sm text-destructive" role="alert">
            {publishError}
          </p>
        ) : null}
      </Dialog>
      <Dialog
        footer={
          <div className="flex gap-2">
            <LabelButton
              labelKey="COMMON_BUTTON_CANCEL"
              onClick={() => setLeaving(null)}
              variant="outline"
            />
            <LabelButton
              labelKey="DIET_MACRO_DISCARD_CONFIRM"
              onClick={() => {
                const how = leaving;
                setLeaving(null);
                setDirty(false);
                if (how === "back") router.push("/diet-plans");
                else setEditing(null);
              }}
            />
          </div>
        }
        onOpenChange={(open) => {
          if (!open) setLeaving(null);
        }}
        open={leaving !== null}
        title={getUiLabel("DIET_MACRO_DISCARD_TITLE")}
      >
        <p className="text-sm">{getUiLabel("DIET_PLAN_DISCARD_BODY")}</p>
      </Dialog>
    </div>
  );
}
