"use client";

import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import type { PlainUiLabelKey } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";
import { SkeletonChart } from "@/components/ui/skeleton-variants";
import {
  DEFAULT_FRAME,
  DEFAULT_MARKER_RULE,
  axisMax,
  barTargetPath,
  gapIndices,
  isOverTarget,
  linePath,
  percentOf,
  plotSize,
  ringTone,
  splitSegments,
  steppedTargetPath,
  thinLabels,
  xAt,
  yAt,
  type MarkerRule,
  type SeriesPoint,
} from "@/lib/chart-geometry";
import { cn } from "@/lib/utils";

export type { MarkerRule, SeriesPoint } from "@/lib/chart-geometry";

const FRAME = DEFAULT_FRAME;
const MAX_X_LABELS = 6;

type BaseProps = {
  /** Label key for the chart title and its `aria-label`. */
  titleKey: PlainUiLabelKey;
  data: SeriesPoint[];
  /** Constant target; each point's own `target` wins when present. */
  target?: number;
  /** Unit shown in the tooltip, for example "kcal". */
  unit?: string;
  /** Red-marker rule; default is "more than 10% over target". */
  markerRule?: MarkerRule;
  /** Legend text for the actual series; domain tasks pass their own key. */
  actualLabelKey?: PlainUiLabelKey;
  loading?: boolean;
  className?: string;
};

type Geometry = {
  x: number;
  y: number;
  gap: boolean;
  over: boolean;
  text: string;
};

function Legend({
  actualLabelKey,
  showTarget,
}: {
  actualLabelKey: PlainUiLabelKey;
  showTarget: boolean;
}) {
  const { getUiLabel } = useUiLabels();
  return (
    <ul className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
      <li className="flex items-center gap-2">
        <svg aria-hidden="true" height="8" width="20">
          <line
            stroke="var(--primary)"
            strokeWidth="2.5"
            x1="0"
            x2="20"
            y1="4"
            y2="4"
          />
        </svg>
        {getUiLabel(actualLabelKey)}
      </li>
      {showTarget ? (
        <li className="flex items-center gap-2">
          <svg aria-hidden="true" height="8" width="20">
            <line
              stroke="var(--muted-foreground)"
              strokeDasharray="4 3"
              strokeWidth="2"
              x1="0"
              x2="20"
              y1="4"
              y2="4"
            />
          </svg>
          {getUiLabel("COMMON_CHART_LEGEND_TARGET")}
        </li>
      ) : null}
    </ul>
  );
}

/** Screen-reader alternative: every point with its value and status. */
function DataTable({
  rows,
}: {
  rows: { label: string; value: string; status: string }[];
}) {
  const { getUiLabel } = useUiLabels();
  return (
    <table className="sr-only">
      <caption>{getUiLabel("COMMON_CHART_TABLE_ARIA")}</caption>
      <thead>
        <tr>
          <th scope="col">{getUiLabel("COMMON_CHART_COLUMN_LABEL")}</th>
          <th scope="col">{getUiLabel("COMMON_CHART_COLUMN_VALUE")}</th>
          <th scope="col">{getUiLabel("COMMON_CHART_COLUMN_STATUS")}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={index}>
            <th scope="row">{row.label}</th>
            <td>{row.value}</td>
            <td>{row.status}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Keyboard/hover access to each point: one roving tab stop, arrow keys move,
 * the active point's tooltip is shown (FND-005 AC-3).
 */
function PointLayer({ points }: { points: Geometry[] }) {
  const [active, setActive] = useState<number | null>(null);
  const [roving, setRoving] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const tooltipId = useId();

  function onKeyDown(event: KeyboardEvent, index: number) {
    const next =
      event.key === "ArrowRight"
        ? Math.min(points.length - 1, index + 1)
        : event.key === "ArrowLeft"
          ? Math.max(0, index - 1)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? points.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    setRoving(next);
    refs.current[next]?.focus();
  }

  const shown = active === null ? null : points[active];
  return (
    <>
      <div className="absolute inset-0" role="group">
        {points.map((point, index) => (
          <button
            aria-describedby={active === index ? tooltipId : undefined}
            aria-label={point.text}
            className="absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            key={index}
            onBlur={() => setActive((c) => (c === index ? null : c))}
            onFocus={() => {
              setActive(index);
              setRoving(index);
            }}
            onKeyDown={(event) => onKeyDown(event, index)}
            onMouseEnter={() => setActive(index)}
            onMouseLeave={() => setActive((c) => (c === index ? null : c))}
            ref={(element) => {
              refs.current[index] = element;
            }}
            style={{
              left: `${(point.x / FRAME.width) * 100}%`,
              top: `${(point.y / FRAME.height) * 100}%`,
            }}
            tabIndex={index === roving ? 0 : -1}
            type="button"
          />
        ))}
      </div>
      {shown ? (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md border bg-card px-2 py-1 text-xs whitespace-nowrap text-foreground shadow-md"
          id={tooltipId}
          role="tooltip"
          style={{
            left: `${(shown.x / FRAME.width) * 100}%`,
            top: `calc(${(shown.y / FRAME.height) * 100}% - 10px)`,
          }}
        >
          {shown.text}
        </div>
      ) : null}
    </>
  );
}

function ChartFrame({
  children,
  className,
  empty,
  legend,
  loading,
  titleKey,
}: {
  children: ReactNode;
  className?: string;
  empty: boolean;
  legend?: ReactNode;
  loading?: boolean;
  titleKey: PlainUiLabelKey;
}) {
  const { getUiLabel } = useUiLabels();
  return (
    <figure
      className={cn("grid gap-3 rounded-xl border bg-card p-5", className)}
    >
      <figcaption className="text-sm font-semibold text-foreground">
        {getUiLabel(titleKey)}
      </figcaption>
      {loading ? (
        <SkeletonChart />
      ) : empty ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          {getUiLabel("COMMON_CHART_EMPTY")}
        </p>
      ) : (
        <>
          {children}
          {legend}
        </>
      )}
    </figure>
  );
}

function useSeries(props: BaseProps) {
  const { getUiLabel } = useUiLabels();
  const rule = props.markerRule ?? DEFAULT_MARKER_RULE;
  const targets = props.data.map((point) => point.target ?? props.target);
  const values = props.data.map((point) => point.value);
  const max = axisMax([...values, ...targets]);
  const gapMarker = getUiLabel("COMMON_CHART_GAP_MARKER");
  const noData = getUiLabel("COMMON_CHART_NO_DATA");
  const overText = getUiLabel("COMMON_CHART_OVER_TARGET_ARIA");

  const geometry = (xOf: (index: number) => number): Geometry[] =>
    props.data.map((point, index) => {
      const over = isOverTarget(point.value, targets[index], rule);
      const gap = point.value === null;
      const base = gap
        ? `${point.label}: ${gapMarker} ${noData}`
        : getUiLabel("COMMON_CHART_TOOLTIP", {
            label: point.label,
            value: point.value as number,
            unit: props.unit ?? "",
          }).trim();
      const { plotHeight } = plotSize(FRAME);
      return {
        x: xOf(index),
        y: gap
          ? FRAME.top + plotHeight - 4
          : yAt(point.value as number, max, FRAME),
        gap,
        over,
        text: over ? `${base} (${overText})` : base,
      };
    });

  const rows = geometry((i) => xAt(i, props.data.length, FRAME)).map(
    (point, index) => ({
      label: props.data[index].label,
      value:
        props.data[index].value === null
          ? noData
          : `${props.data[index].value}${props.unit ? ` ${props.unit}` : ""}`,
      status: point.over ? overText : "",
    }),
  );

  return { max, targets, values, rule, geometry, rows, gapMarker };
}

function Axes({
  max,
  labels,
  xs,
}: {
  max: number;
  labels: string[];
  xs: number[];
}) {
  const { plotHeight } = plotSize(FRAME);
  const shown = thinLabels(labels.length, MAX_X_LABELS);
  return (
    <>
      {[0, 0.5, 1].map((fraction) => {
        const y = FRAME.top + plotHeight * (1 - fraction);
        return (
          <g key={fraction}>
            <line
              stroke="var(--border)"
              strokeDasharray={fraction ? "3 5" : undefined}
              x1={FRAME.left}
              x2={FRAME.width - FRAME.right}
              y1={y}
              y2={y}
            />
            <text
              fill="var(--muted-foreground)"
              fontSize="13"
              textAnchor="end"
              x={FRAME.left - 8}
              y={y + 4}
            >
              {Math.round(max * fraction)}
            </text>
          </g>
        );
      })}
      {shown.map((index) => (
        <text
          fill="var(--muted-foreground)"
          fontSize="13"
          key={index}
          textAnchor="middle"
          x={xs[index]}
          y={FRAME.height - 10}
        >
          {labels[index]}
        </text>
      ))}
    </>
  );
}

/**
 * Solid actual line, dashed (optionally stepped) target line, red markers over
 * the threshold, breaks and a "·" marker where there is no data (FND-005 AC-1..4).
 */
export function LineChartWithTarget(props: BaseProps) {
  const { getUiLabel } = useUiLabels();
  const { data } = props;
  const { max, targets, values, geometry, rows, gapMarker } = useSeries(props);
  const xs = data.map((_, i) => xAt(i, data.length, FRAME));
  const points = geometry((i) => xs[i]);
  const segments = splitSegments(values);
  const hasTarget = targets.some((t) => t !== undefined);

  return (
    <ChartFrame
      className={props.className}
      empty={data.length === 0}
      legend={
        <Legend
          actualLabelKey={props.actualLabelKey ?? "COMMON_CHART_LEGEND_ACTUAL"}
          showTarget={hasTarget}
        />
      }
      loading={props.loading}
      titleKey={props.titleKey}
    >
      <div className="relative">
        <svg
          aria-label={getUiLabel(props.titleKey)}
          className="h-auto w-full"
          role="img"
          viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        >
          <Axes labels={data.map((p) => p.label)} max={max} xs={xs} />
          {hasTarget ? (
            <path
              d={steppedTargetPath(targets, max, FRAME)}
              data-series="target"
              fill="none"
              stroke="var(--muted-foreground)"
              strokeDasharray="6 5"
              strokeWidth="2"
            />
          ) : null}
          {segments.map((segment) => (
            <path
              d={linePath(segment, data.length, values, max, FRAME)}
              data-segment={segment.join(",")}
              data-series="actual"
              fill="none"
              key={segment[0]}
              stroke="var(--primary)"
              strokeLinejoin="round"
              strokeWidth="2.5"
            />
          ))}
          {points.map((point, index) =>
            point.gap ? (
              <text
                aria-hidden="true"
                data-gap={index}
                fill="var(--muted-foreground)"
                fontSize="20"
                key={index}
                textAnchor="middle"
                x={point.x}
                y={point.y}
              >
                {gapMarker}
              </text>
            ) : (
              <circle
                cx={point.x}
                cy={point.y}
                data-marker={point.over ? "over" : "normal"}
                fill={point.over ? "var(--chart-alert)" : "var(--primary)"}
                key={index}
                r={point.over ? 5.5 : 3.5}
              />
            ),
          )}
        </svg>
        <PointLayer points={points} />
      </div>
      <DataTable rows={rows} />
    </ChartFrame>
  );
}

/** Bars with a target line; bars over the threshold are red (FND-005 AC-5). */
export function BarChartWithTarget(props: BaseProps) {
  const { getUiLabel } = useUiLabels();
  const { data } = props;
  const { max, targets, values, geometry, rows } = useSeries(props);
  const { plotWidth, plotHeight } = plotSize(FRAME);
  const band = data.length ? plotWidth / data.length : plotWidth;
  const barWidth = Math.min(44, band * 0.6);
  const xs = data.map((_, i) => FRAME.left + band * (i + 0.5));
  const points = geometry((i) => xs[i]);
  const hasTarget = targets.some((t) => t !== undefined);

  return (
    <ChartFrame
      className={props.className}
      empty={data.length === 0}
      legend={
        <Legend
          actualLabelKey={props.actualLabelKey ?? "COMMON_CHART_LEGEND_ACTUAL"}
          showTarget={hasTarget}
        />
      }
      loading={props.loading}
      titleKey={props.titleKey}
    >
      <div className="relative">
        <svg
          aria-label={getUiLabel(props.titleKey)}
          className="h-auto w-full"
          role="img"
          viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        >
          <Axes labels={data.map((p) => p.label)} max={max} xs={xs} />
          {values.map((value, index) => {
            if (value === null) return null;
            const height = (value / max) * plotHeight;
            return (
              <rect
                data-bar={points[index].over ? "over" : "normal"}
                fill={
                  points[index].over ? "var(--chart-alert)" : "var(--primary)"
                }
                height={height}
                key={index}
                rx="4"
                width={barWidth}
                x={xs[index] - barWidth / 2}
                y={FRAME.top + plotHeight - height}
              />
            );
          })}
          {hasTarget ? (
            <path
              d={barTargetPath(targets, max, FRAME)}
              data-series="target"
              fill="none"
              stroke="var(--foreground)"
              strokeDasharray="6 5"
              strokeWidth="2"
            />
          ) : null}
        </svg>
        <PointLayer points={points} />
      </div>
      <DataTable rows={rows} />
    </ChartFrame>
  );
}

/** Trend only: no axes. Decorative with a text alternative (FND-005 AC-7). */
export function Sparkline({
  className,
  label,
  titleKey = "COMMON_CHART_SPARKLINE_ARIA",
  values,
}: {
  values: (number | null)[];
  /** Replaces the generic title in the text alternative, for example a parameter name. */
  label?: string;
  titleKey?: PlainUiLabelKey;
  className?: string;
}) {
  const { getUiLabel } = useUiLabels();
  const width = 96;
  const height = 28;
  const frame = { width, height, left: 2, right: 2, top: 3, bottom: 3 };
  const real = values.filter((v): v is number => v !== null);
  const alt = `${label ?? getUiLabel(titleKey)}: ${values
    .map((v) => (v === null ? getUiLabel("COMMON_CHART_NO_DATA") : v))
    .join(", ")}`;
  const flat = real.length < 2;
  const lo = Math.min(...real);
  const hi = Math.max(...real);
  const span = hi - lo || 1;
  const scaled = values.map((v) => (v === null ? null : v - lo));

  return (
    <svg
      aria-label={alt}
      className={cn("h-7 w-24", className)}
      role="img"
      viewBox={`0 0 ${width} ${height}`}
    >
      {flat ? (
        <line
          data-sparkline="flat"
          stroke="var(--chart-neutral)"
          strokeLinecap="round"
          strokeWidth="2"
          x1={frame.left + 8}
          x2={width - frame.right - 8}
          y1={height / 2}
          y2={height / 2}
        />
      ) : (
        splitSegments(scaled).map((segment) => (
          <path
            d={linePath(segment, values.length, scaled, span, frame)}
            data-sparkline="line"
            fill="none"
            key={segment[0]}
            stroke="var(--primary)"
            strokeLinejoin="round"
            strokeWidth="2"
          />
        ))
      )}
    </svg>
  );
}

/** Progress ring: grey 0 %, yellow 1-99 %, blue 100 %, centre text "x / y" (FND-005 AC-6). */
export function Ring({
  className,
  done,
  size = 96,
  total,
}: {
  done: number;
  total: number;
  size?: number;
  className?: string;
}) {
  const { getUiLabel } = useUiLabels();
  const percent = percentOf(done, total);
  const tone = ringTone(percent);
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const color = {
    neutral: "var(--chart-neutral)",
    progress: "var(--chart-progress)",
    complete: "var(--chart-complete)",
  }[tone];
  const value = getUiLabel("COMMON_CHART_RING_VALUE", { done, total });

  return (
    <div
      aria-label={`${getUiLabel("COMMON_CHART_RING_ARIA", { percent })} (${value})`}
      className={cn(
        "relative inline-flex items-center justify-center",
        className,
      )}
      data-tone={tone}
      role="img"
      style={{ height: size, width: size }}
    >
      <svg
        aria-hidden="true"
        className="-rotate-90"
        height={size}
        viewBox="0 0 100 100"
        width={size}
      >
        <circle
          cx="50"
          cy="50"
          fill="none"
          r={radius}
          stroke="var(--muted)"
          strokeWidth="10"
        />
        <circle
          cx="50"
          cy="50"
          fill="none"
          r={radius}
          stroke={color}
          strokeDasharray={`${(circumference * percent) / 100} ${circumference}`}
          strokeLinecap="round"
          strokeWidth="10"
        />
      </svg>
      <span
        aria-hidden="true"
        className="absolute text-sm font-semibold text-foreground"
      >
        {value}
      </span>
    </div>
  );
}
