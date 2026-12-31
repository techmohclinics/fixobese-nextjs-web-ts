"use client";

import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

export type TabItem = {
  value: string;
  label: ReactNode;
  content: ReactNode;
  disabled?: boolean;
};
type TabsProps = {
  tabs: TabItem[];
  ariaLabel: string;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  className?: string;
};

export default function Tabs({
  ariaLabel,
  className,
  defaultValue,
  onValueChange,
  tabs,
  value,
}: TabsProps) {
  const id = useId();
  const tabListRef = useRef<HTMLDivElement>(null);
  const [internalValue, setInternalValue] = useState(
    defaultValue ?? tabs.find((tab) => !tab.disabled)?.value ?? "",
  );
  const selectedValue = value ?? internalValue;
  const selectedTab =
    tabs.find((tab) => tab.value === selectedValue) ?? tabs[0];

  function selectTab(nextValue: string) {
    if (value === undefined) setInternalValue(nextValue);
    onValueChange?.(nextValue);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const enabledTabs = tabs.filter((tab) => !tab.disabled);
    const currentIndex = enabledTabs.findIndex(
      (tab) => tab.value === selectedValue,
    );
    let nextIndex: number | undefined;
    if (event.key === "ArrowRight")
      nextIndex = (currentIndex + 1) % enabledTabs.length;
    if (event.key === "ArrowLeft")
      nextIndex = (currentIndex - 1 + enabledTabs.length) % enabledTabs.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = enabledTabs.length - 1;
    if (nextIndex === undefined) return;
    event.preventDefault();
    const nextTab = enabledTabs[nextIndex];
    selectTab(nextTab.value);
    tabListRef.current
      ?.querySelector<HTMLButtonElement>(
        `[data-tab-value="${CSS.escape(nextTab.value)}"]`,
      )
      ?.focus();
  }

  if (!selectedTab) return null;

  return (
    <div className={cn("grid gap-4", className)}>
      <div
        aria-label={ariaLabel}
        className="inline-flex w-fit items-center gap-1 rounded-lg bg-muted p-1"
        ref={tabListRef}
        role="tablist"
      >
        {tabs.map((tab) => {
          const selected = tab.value === selectedTab.value;
          return (
            <button
              aria-controls={`${id}-panel-${tab.value}`}
              aria-selected={selected}
              className={cn(
                "min-h-9 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50",
                selected && "bg-card text-foreground shadow-sm",
              )}
              data-tab-value={tab.value}
              disabled={tab.disabled}
              id={`${id}-tab-${tab.value}`}
              key={tab.value}
              onClick={() => selectTab(tab.value)}
              onKeyDown={handleKeyDown}
              role="tab"
              tabIndex={selected ? 0 : -1}
              type="button"
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div
        aria-labelledby={`${id}-tab-${selectedTab.value}`}
        className="outline-none focus-visible:ring-2 focus-visible:ring-ring"
        id={`${id}-panel-${selectedTab.value}`}
        role="tabpanel"
        tabIndex={0}
      >
        {selectedTab.content}
      </div>
    </div>
  );
}
