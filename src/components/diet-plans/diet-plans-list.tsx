"use client";

import Link from "@/components/ui/app-link";
import { useCallback, useEffect, useRef, useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { apiRequest } from "@/lib/api/client";
import { errorToLabelKey } from "@/lib/errors/app-error";
import { formatClinicDateTime } from "@/lib/patient/datetime";
import {
  LIST_FILTERS,
  type ListFilter,
  type PlanList,
  type PlanRow,
  type PlanStatus,
} from "@/lib/diet-plans/types";
import Badge from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import Input from "@/components/ui/input";
import LabelButton from "@/components/ui/label-button";
import SegmentedControl from "@/components/ui/segmented-control";

const PAGE_SIZE = 20;
const SEARCH_DELAY_MS = 300;

const FILTER_LABEL = {
  all: "DIET_PLANS_FILTER_ALL",
  not_set: "DIET_PLANS_FILTER_NOT_SET",
  draft: "DIET_PLANS_FILTER_DRAFT",
  published: "DIET_PLANS_FILTER_PUBLISHED",
} as const;
const STATUS = {
  NOT_SET: { key: "DIET_PLANS_STATUS_NOT_SET", variant: "neutral" },
  DRAFT: { key: "DIET_PLANS_STATUS_DRAFT", variant: "warning" },
  PUBLISHED: { key: "DIET_PLANS_STATUS_PUBLISHED", variant: "success" },
} as const satisfies Record<PlanStatus, { key: string; variant: string }>;

/**
 * Diet plans (DIE-018): the dietitian's consult patients with plan status, last published
 * and daily calories against target. The ERP filters, searches and pages; the chips and the
 * search box work together. Open goes to the plan of that patient.
 */
export default function DietPlansList() {
  const { getUiLabel } = useUiLabels();
  const [filter, setFilter] = useState<ListFilter>("all");
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PlanList | null>(null);
  const [error, setError] = useState<unknown>(null);
  const ticket = useRef(0);

  useEffect(() => {
    const wait = setTimeout(() => {
      setSearch(typed.trim());
      setPage(1);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(wait);
  }, [typed]);

  const load = useCallback(async () => {
    const mine = ++ticket.current;
    try {
      const { data: list } = await apiRequest<PlanList>("/api/diet-plans", {
        params: {
          status: filter,
          page,
          pageSize: PAGE_SIZE,
          ...(search ? { search } : {}),
        },
      });
      if (mine !== ticket.current) return;
      setData(list);
      setError(null);
    } catch (failure) {
      if (mine === ticket.current) setError(failure);
    }
  }, [filter, page, search]);

  useEffect(() => {
    const start = setTimeout(() => void load(), 0);
    return () => clearTimeout(start);
  }, [load]);

  const calories = (row: PlanRow) =>
    row.plannedCalories !== null && row.targetCalories !== null
      ? getUiLabel("DIET_PLANS_CALORIES_BOTH", {
          planned: row.plannedCalories.toLocaleString("en-US"),
          target: row.targetCalories.toLocaleString("en-US"),
        })
      : row.plannedCalories !== null
        ? getUiLabel("DIET_PLANS_CALORIES_PLAN_ONLY", {
            planned: row.plannedCalories.toLocaleString("en-US"),
          })
        : row.targetCalories !== null
          ? getUiLabel("DIET_PLANS_CALORIES_TARGET_ONLY", {
              target: row.targetCalories.toLocaleString("en-US"),
            })
          : getUiLabel("DIET_VALUE_NONE");

  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const filtered = filter !== "all" || search !== "";

  return (
    <div className="grid gap-4">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">
          {getUiLabel("DIET_PLANS_TITLE")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {getUiLabel("DIET_PLANS_SUBTITLE")}
        </p>
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl
          ariaLabel={getUiLabel("DIET_PLANS_FILTER_ARIA")}
          onChange={(value) => {
            setFilter(value);
            setPage(1);
          }}
          options={LIST_FILTERS.map((f) => ({
            value: f,
            label: getUiLabel(FILTER_LABEL[f]),
          }))}
          value={filter}
        />
        <Input
          aria-label={getUiLabel("DIET_PLANS_SEARCH_LABEL")}
          className="max-w-xs"
          onChange={(e) => setTyped(e.target.value)}
          placeholder={getUiLabel("DIET_PLANS_SEARCH_PLACEHOLDER")}
          type="search"
          value={typed}
        />
      </div>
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
              {getUiLabel(
                filtered ? "DIET_PLANS_EMPTY_FILTERED" : "DIET_PLANS_EMPTY",
              )}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">
                  {getUiLabel("DIET_PLANS_TABLE_CAPTION")}
                </caption>
                <thead>
                  <tr className="text-left text-muted-foreground">
                    {(
                      [
                        "DIET_PLANS_COLUMN_PATIENT",
                        "DIET_PLANS_COLUMN_STATUS",
                        "DIET_PLANS_COLUMN_LAST_PUBLISHED",
                        "DIET_PLANS_COLUMN_CALORIES",
                      ] as const
                    ).map((key) => (
                      <th
                        className="py-1 pr-3 font-medium"
                        key={key}
                        scope="col"
                      >
                        {getUiLabel(key)}
                      </th>
                    ))}
                    <th className="py-1" />
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row) => {
                    const status = STATUS[row.status];
                    return (
                      <tr className="border-t" key={row.patientId}>
                        <th
                          className="py-2 pr-3 text-left font-normal"
                          scope="row"
                        >
                          <div className="font-medium">{row.patientName}</div>
                          <div className="text-xs text-muted-foreground">
                            {row.patientId}
                          </div>
                        </th>
                        <td className="py-2 pr-3">
                          <div className="flex flex-wrap items-center gap-1">
                            <Badge variant={status.variant}>
                              {getUiLabel(status.key)}
                            </Badge>
                            {row.hasDraft && row.status === "PUBLISHED" ? (
                              <Badge variant="warning">
                                {getUiLabel("DIET_PLANS_DRAFT_WAITING")}
                              </Badge>
                            ) : null}
                          </div>
                        </td>
                        <td className="py-2 pr-3">
                          {row.lastPublished
                            ? formatClinicDateTime(row.lastPublished)
                            : getUiLabel("DIET_VALUE_NONE")}
                        </td>
                        <td className="py-2 pr-3">{calories(row)}</td>
                        <td className="py-2 text-right">
                          <Link
                            aria-label={getUiLabel("DIET_PLANS_OPEN_ARIA", {
                              patient: row.patientName,
                            })}
                            className="inline-flex min-h-8 items-center rounded-full border border-primary px-3 text-sm text-primary hover:border-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            href={`/diet-plans/${encodeURIComponent(row.patientId)}`}
                          >
                            {getUiLabel("DIET_PLANS_OPEN")}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {pages > 1 ? (
            <div className="flex items-center gap-2">
              <LabelButton
                disabled={page <= 1}
                labelKey="COMMON_PAGER_PREVIOUS"
                onClick={() => setPage(page - 1)}
                variant="outline"
              />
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
    </div>
  );
}
