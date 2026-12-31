import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ChartPoint = { label: string; value: number };
type ChartProps = { title: string; data: ChartPoint[]; className?: string };

function ChartFigure({
  title,
  className,
  children,
}: ChartProps & { children: ReactNode }) {
  return (
    <figure
      className={cn("grid gap-4 rounded-xl border bg-card p-5", className)}
    >
      <figcaption className="text-sm font-semibold text-foreground">
        {title}
      </figcaption>
      {children}
    </figure>
  );
}

export function BarChart({ title, data, className }: ChartProps) {
  const width = 640;
  const height = 230;
  const left = 24;
  const right = 12;
  const top = 12;
  const bottom = 38;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const max = Math.max(1, ...data.map((point) => point.value));
  const band = data.length ? plotWidth / data.length : plotWidth;
  const barWidth = Math.min(44, band * 0.56);

  return (
    <ChartFigure className={className} data={data} title={title}>
      <svg
        aria-label={title}
        className="h-auto w-full overflow-visible"
        role="img"
        viewBox={`0 0 ${width} ${height}`}
      >
        {[0, 0.5, 1].map((fraction) => {
          const y = top + plotHeight * fraction;
          return (
            <line
              key={fraction}
              stroke="var(--border)"
              strokeDasharray={fraction ? "3 5" : undefined}
              x1={left}
              x2={width - right}
              y1={y}
              y2={y}
            />
          );
        })}
        {data.map((point, index) => {
          const barHeight = (point.value / max) * plotHeight;
          const x = left + band * index + (band - barWidth) / 2;
          const y = top + plotHeight - barHeight;
          return (
            <g key={`${point.label}-${index}`}>
              <rect
                fill="var(--primary)"
                height={barHeight}
                rx="6"
                width={barWidth}
                x={x}
                y={y}
              >
                <title>{`${point.label}: ${point.value}`}</title>
              </rect>
              <text
                fill="var(--muted-foreground)"
                fontSize="12"
                textAnchor="middle"
                x={x + barWidth / 2}
                y={height - 10}
              >
                {point.label}
              </text>
            </g>
          );
        })}
      </svg>
    </ChartFigure>
  );
}

export function LineChart({ title, data, className }: ChartProps) {
  const width = 640;
  const height = 230;
  const left = 24;
  const right = 18;
  const top = 18;
  const bottom = 38;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const max = Math.max(1, ...data.map((point) => point.value));
  const points = data.map((point, index) => {
    const x =
      data.length < 2
        ? left + plotWidth / 2
        : left + (plotWidth * index) / (data.length - 1);
    const y = top + plotHeight - (point.value / max) * plotHeight;
    return { ...point, x, y };
  });

  return (
    <ChartFigure className={className} data={data} title={title}>
      <svg
        aria-label={title}
        className="h-auto w-full overflow-visible"
        role="img"
        viewBox={`0 0 ${width} ${height}`}
      >
        {[0, 0.5, 1].map((fraction) => {
          const y = top + plotHeight * fraction;
          return (
            <line
              key={fraction}
              stroke="var(--border)"
              strokeDasharray={fraction ? "3 5" : undefined}
              x1={left}
              x2={width - right}
              y1={y}
              y2={y}
            />
          );
        })}
        {points.length > 1 ? (
          <polyline
            fill="none"
            points={points.map((point) => `${point.x},${point.y}`).join(" ")}
            stroke="var(--primary)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />
        ) : null}
        {points.map((point, index) => (
          <g key={`${point.label}-${index}`}>
            <circle
              cx={point.x}
              cy={point.y}
              fill="var(--card)"
              r="5"
              stroke="var(--primary)"
              strokeWidth="3"
            >
              <title>{`${point.label}: ${point.value}`}</title>
            </circle>
            <text
              fill="var(--muted-foreground)"
              fontSize="12"
              textAnchor="middle"
              x={point.x}
              y={height - 10}
            >
              {point.label}
            </text>
          </g>
        ))}
      </svg>
    </ChartFigure>
  );
}

export type DonutChartPoint = ChartPoint & {
  tone?: "primary" | "success" | "warning" | "highlight" | "muted";
};
type DonutChartProps = {
  title: string;
  data: DonutChartPoint[];
  className?: string;
};
const donutTones = {
  primary: "var(--primary)",
  success: "var(--success)",
  warning: "var(--warning)",
  highlight: "var(--highlight)",
  muted: "var(--muted-foreground)",
} satisfies Record<NonNullable<DonutChartPoint["tone"]>, string>;

export function DonutChart({ title, data, className }: DonutChartProps) {
  const total = data.reduce((sum, point) => sum + Math.max(0, point.value), 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const segments = data.reduce<{ segment: number; offset: number }[]>(
    (acc, point) => {
      const value = Math.max(0, point.value);
      const segment = total ? (value / total) * circumference : 0;
      const previous = acc[acc.length - 1];
      acc.push({
        segment,
        offset: previous ? previous.offset + previous.segment : 0,
      });
      return acc;
    },
    [],
  );

  return (
    <ChartFigure className={className} data={data} title={title}>
      <div className="grid items-center gap-5 sm:grid-cols-[auto_1fr]">
        <svg
          aria-label={title}
          className="mx-auto size-40 -rotate-90"
          role="img"
          viewBox="0 0 140 140"
        >
          <circle
            cx="70"
            cy="70"
            fill="none"
            r={radius}
            stroke="var(--muted)"
            strokeWidth="18"
          />
          {data.map((point, index) => {
            const value = Math.max(0, point.value);
            const { segment, offset: currentOffset } = segments[index];
            return (
              <circle
                key={`${point.label}-${index}`}
                cx="70"
                cy="70"
                fill="none"
                r={radius}
                stroke={donutTones[point.tone ?? "primary"]}
                strokeDasharray={`${segment} ${circumference - segment}`}
                strokeDashoffset={-currentOffset}
                strokeWidth="18"
              >
                <title>{`${point.label}: ${value}`}</title>
              </circle>
            );
          })}
          <text
            fill="var(--foreground)"
            fontSize="20"
            fontWeight="600"
            textAnchor="middle"
            transform="rotate(90 70 70)"
            x="70"
            y="77"
          >
            {total}
          </text>
        </svg>
        <ul className="grid gap-3">
          {data.map((point, index) => (
            <li
              className="flex items-center justify-between gap-4 text-sm"
              key={`${point.label}-${index}`}
            >
              <span className="flex items-center gap-2 text-muted-foreground">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full"
                  style={{
                    backgroundColor: donutTones[point.tone ?? "primary"],
                  }}
                />
                {point.label}
              </span>
              <span className="font-medium text-foreground tabular-nums">
                {point.value}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </ChartFigure>
  );
}
