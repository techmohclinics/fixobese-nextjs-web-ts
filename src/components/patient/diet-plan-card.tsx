"use client";

import Link from "@/components/ui/app-link";
import { useEffect, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { formatClinicDateTime } from "@/lib/patient/datetime";
import type { Builder } from "@/lib/diet-plans/types";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const linkClass =
  "inline-flex min-h-8 cursor-pointer items-center rounded-full border border-primary px-3 text-sm text-primary hover:border-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/**
 * Diet plan card on the Dietitian's Patient details (DIE-011): plan status (Not set, Draft or
 * Published), when it was last published, Open plan and Adjust plan. Plans and targets need a
 * dietitian consult, so without one the status is Not set and both links are off, with the
 * reason. Read only: building and publishing happen on the plan screen.
 */
export default function DietPlanCard({ patientId }: { patientId: string }) {
  const { getUiLabel } = useUiLabels();
  const [builder, setBuilder] = useState<Builder | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    apiRequest<Builder>(`/api/diet-plans/${encodeURIComponent(patientId)}`)
      .then(({ data }) => live && setBuilder(data))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [patientId]);

  const status = !builder
    ? null
    : builder.draft
      ? { key: "DIET_PLANS_STATUS_DRAFT" as const, variant: "warning" as const }
      : builder.published
        ? {
            key: "DIET_PLANS_STATUS_PUBLISHED" as const,
            variant: "success" as const,
          }
        : {
            key: "DIET_PLANS_STATUS_NOT_SET" as const,
            variant: "neutral" as const,
          };
  const lastPublished = builder?.published?.publishedAt ?? null;
  const allowed = !!builder?.hadConsult;
  const open = `/diet-plans/${encodeURIComponent(patientId)}`;
  const targets = `/macro-targets?patient=${encodeURIComponent(patientId)}`;

  return (
    <Card className="grid gap-3 p-4">
      <h2 className="text-base font-semibold">
        {getUiLabel("DIET_DETAILS_PLAN_CARD_TITLE")}
      </h2>
      {failed ? (
        <p className="text-sm text-destructive" role="alert">
          {getUiLabel("DIET_DETAILS_PLAN_LOAD_ERROR")}
        </p>
      ) : null}
      {builder && status ? (
        <>
          <dl className="grid gap-1 text-sm">
            <div className="flex items-center gap-2">
              <dt className="text-muted-foreground">
                {getUiLabel("DIET_DETAILS_PLAN_STATUS_LABEL")}
              </dt>
              <dd>
                <Badge variant={status.variant}>{getUiLabel(status.key)}</Badge>
              </dd>
            </div>
            <div className="flex items-center gap-2">
              <dt className="text-muted-foreground">
                {getUiLabel("DIET_DETAILS_PLAN_LAST_PUBLISHED_LABEL")}
              </dt>
              <dd>
                {lastPublished
                  ? formatClinicDateTime(lastPublished)
                  : getUiLabel("DIET_VALUE_NONE")}
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap items-center gap-2">
            {allowed ? (
              <>
                <Link className={linkClass} href={open}>
                  {getUiLabel("DIET_DETAILS_PLAN_OPEN_BUTTON")}
                </Link>
                <Link className={linkClass} href={targets}>
                  {getUiLabel("DIET_DETAILS_TARGETS_BUTTON")}
                </Link>
              </>
            ) : (
              <>
                <button
                  aria-disabled="true"
                  className={`${linkClass} cursor-not-allowed opacity-50`}
                  disabled
                  title={getUiLabel("DIET_DETAILS_PLAN_OPEN_DISABLED_HINT")}
                  type="button"
                >
                  {getUiLabel("DIET_DETAILS_PLAN_OPEN_BUTTON")}
                </button>
                <span className="text-sm text-muted-foreground">
                  {getUiLabel("DIET_DETAILS_PLAN_OPEN_DISABLED_HINT")}
                </span>
              </>
            )}
          </div>
        </>
      ) : null}
    </Card>
  );
}
