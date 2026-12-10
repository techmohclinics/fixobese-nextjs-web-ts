"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import { cn } from "@/lib/utils";
import {
  daysInMonth,
  isOutOfRange,
  monthGrid,
  parseIso,
  toIso,
} from "@/lib/calendar";

type CalendarProps = {
  /** Selected ISO date. */
  value?: string;
  onSelect: (iso: string) => void;
  min?: string;
  max?: string;
  className?: string;
};

const MONTHS = Array.from({ length: 12 }, (_, m) =>
  new Intl.DateTimeFormat("en", { month: "long" }).format(new Date(2000, m, 1)),
);
const WEEKDAYS = Array.from({ length: 7 }, (_, d) => ({
  short: new Intl.DateTimeFormat("en", { weekday: "narrow" }).format(
    new Date(2000, 0, 2 + d),
  ),
  long: new Intl.DateTimeFormat("en", { weekday: "long" }).format(
    new Date(2000, 0, 2 + d),
  ),
}));

/**
 * Figma "Date Picker" card: white, 1 px grey border, rounded; month and year
 * selectors with previous/next buttons; the selected day is a primary-green
 * circle. Day grid is keyboard operable (arrows, Home/End, PageUp/PageDown).
 */
export default function Calendar({
  value,
  onSelect,
  min,
  max,
  className,
}: CalendarProps) {
  const { getUiLabel } = useUiLabels();
  const selected = parseIso(value);
  const today = new Date();
  const start = selected ?? {
    y: today.getFullYear(),
    m: today.getMonth(),
    d: today.getDate(),
  };
  const [view, setView] = useState({ y: start.y, m: start.m });
  const [focusDay, setFocusDay] = useState(start.d);
  const years = Array.from(
    { length: 121 },
    (_, i) => today.getFullYear() + 5 - i,
  );

  function shift(months: number) {
    const date = new Date(view.y, view.m + months, 1);
    setView({ y: date.getFullYear(), m: date.getMonth() });
    setFocusDay((d) =>
      Math.min(d, daysInMonth(date.getFullYear(), date.getMonth())),
    );
  }

  function handleKey(event: KeyboardEvent<HTMLButtonElement>, day: number) {
    const steps: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    let target: Date | null = null;
    if (event.key in steps)
      target = new Date(view.y, view.m, day + steps[event.key]);
    else if (event.key === "Home") target = new Date(view.y, view.m, 1);
    else if (event.key === "End")
      target = new Date(view.y, view.m, daysInMonth(view.y, view.m));
    else if (event.key === "PageUp") target = new Date(view.y, view.m - 1, day);
    else if (event.key === "PageDown")
      target = new Date(view.y, view.m + 1, day);
    if (!target) return;
    event.preventDefault();
    setView({ y: target.getFullYear(), m: target.getMonth() });
    setFocusDay(target.getDate());
    queueMicrotask(() =>
      document
        .getElementById(
          `cal-${target.getFullYear()}-${target.getMonth()}-${target.getDate()}`,
        )
        ?.focus(),
    );
  }

  const selectClass =
    "h-10 rounded-lg border-0 bg-transparent px-2 text-sm font-medium text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";
  const navClass =
    "inline-flex size-10 items-center justify-center rounded-full text-foreground hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

  return (
    <div
      aria-label={getUiLabel("COMMON_CALENDAR_CHOOSE_DATE")}
      className={cn(
        "w-[300px] rounded-[17px] border border-border bg-card",
        className,
      )}
      role="group"
    >
      <div className="flex items-center justify-between px-2 pt-2">
        <button
          aria-label={getUiLabel("COMMON_CALENDAR_PREV_MONTH")}
          className={navClass}
          onClick={() => shift(-1)}
          type="button"
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
        </button>
        <div className="flex items-center">
          <select
            aria-label={getUiLabel("COMMON_CALENDAR_MONTH_ARIA")}
            className={selectClass}
            onChange={(e) =>
              setView((v) => ({ ...v, m: Number(e.target.value) }))
            }
            value={view.m}
          >
            {MONTHS.map((name, m) => (
              <option key={name} value={m}>
                {name}
              </option>
            ))}
          </select>
          <select
            aria-label={getUiLabel("COMMON_CALENDAR_YEAR_ARIA")}
            className={selectClass}
            onChange={(e) =>
              setView((v) => ({ ...v, y: Number(e.target.value) }))
            }
            value={view.y}
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <button
          aria-label={getUiLabel("COMMON_CALENDAR_NEXT_MONTH")}
          className={navClass}
          onClick={() => shift(1)}
          type="button"
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </button>
      </div>
      <table className="w-full table-fixed border-collapse p-2" role="grid">
        <thead>
          <tr>
            {WEEKDAYS.map((d) => (
              <th
                abbr={d.long}
                className="h-9 text-xs font-medium text-muted-foreground"
                key={d.long}
                scope="col"
              >
                {d.short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthGrid(view.y, view.m).map((week, w) => (
            <tr key={w}>
              {week.map((day, i) => {
                if (!day) return <td key={i} />;
                const iso = toIso(view.y, view.m, day);
                const isSelected = iso === value;
                const disabled = isOutOfRange(iso, min, max);
                return (
                  <td className="p-0.5 text-center" key={i}>
                    <button
                      aria-disabled={disabled || undefined}
                      aria-pressed={isSelected}
                      className={cn(
                        "mx-auto flex size-9 items-center justify-center rounded-full text-sm text-foreground hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                        isSelected &&
                          "bg-primary text-primary-foreground hover:bg-primary-hover",
                        disabled &&
                          "cursor-not-allowed text-disabled-foreground hover:bg-transparent",
                      )}
                      id={`cal-${view.y}-${view.m}-${day}`}
                      onClick={() => !disabled && onSelect(iso)}
                      onKeyDown={(e) => handleKey(e, day)}
                      tabIndex={day === focusDay ? 0 : -1}
                      type="button"
                    >
                      {day}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
