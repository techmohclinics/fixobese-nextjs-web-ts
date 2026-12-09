import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type TimelineItem = {
  /** Who did it (Activity use). */
  actor?: ReactNode;
  /** The action, or the entry title. */
  title: ReactNode;
  description?: ReactNode;
  timestamp?: ReactNode;
  /** Machine-readable time for `<time datetime>`. */
  dateTime?: string;
  tone?: "default" | "success" | "warning";
};
type TimelineProps = {
  items: TimelineItem[];
  /** Accessible name of the list (for example COMMON_TIMELINE_ARIA). */
  ariaLabel?: string;
  className?: string;
};
const tones = {
  default: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
} satisfies Record<NonNullable<TimelineItem["tone"]>, string>;

/** Entries render in the order supplied (newest first is the caller's choice). */
export default function Timeline({
  ariaLabel,
  items,
  className,
}: TimelineProps) {
  return (
    <ol aria-label={ariaLabel} className={cn("grid", className)}>
      {items.map((item, index) => (
        <li
          className="relative grid grid-cols-[1rem_1fr] gap-x-3 pb-6 last:pb-0"
          key={index}
        >
          {index < items.length - 1 ? (
            <span
              aria-hidden="true"
              className="absolute top-3 left-[0.4375rem] h-full w-px bg-border"
            />
          ) : null}
          <span
            aria-hidden="true"
            className={cn(
              "relative z-10 mt-1.5 size-2 rounded-full ring-4 ring-card",
              tones[item.tone ?? "default"],
            )}
          />
          <div className="grid gap-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h3 className="text-sm font-medium text-foreground">
                {item.actor ? (
                  <span className="font-semibold">{item.actor} </span>
                ) : null}
                {item.title}
              </h3>
              {item.timestamp ? (
                <time
                  className="text-xs text-muted-foreground"
                  dateTime={item.dateTime}
                >
                  {item.timestamp}
                </time>
              ) : null}
            </div>
            {item.description ? (
              <p className="text-sm leading-6 text-muted-foreground">
                {item.description}
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
