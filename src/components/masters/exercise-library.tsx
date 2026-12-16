"use client";

import { useState } from "react";
import useUiLabels from "@/hooks/use-ui-label";
import type { PlainUiLabelKey } from "@/types";
import BodyPartsMaster from "@/components/masters/body-parts-master";
import ExercisesMaster from "@/components/masters/exercises-master";
import FocusMaster from "@/components/masters/focus-master";

const TABS: [string, PlainUiLabelKey, () => React.ReactNode][] = [
  ["exercises", "ADMIN_EXERCISES_TITLE", () => <ExercisesMaster />],
  ["body-parts", "ADMIN_BODYPARTS_TITLE", () => <BodyPartsMaster />],
  ["focus", "ADMIN_FOCUS_TITLE", () => <FocusMaster />],
];

/** The Exercises, Body parts and Workout focus masters in one place (open question 56). */
export default function ExerciseLibrary() {
  const { getUiLabel: t } = useUiLabels();
  const [tab, setTab] = useState("exercises");
  return (
    <div className="grid gap-4">
      <div className="flex gap-2" role="tablist">
        {TABS.map(([id, label]) => (
          <button
            aria-selected={tab === id}
            className={`rounded-md border px-3 py-1.5 text-sm ${tab === id ? "bg-primary text-primary-foreground" : ""}`}
            key={id}
            onClick={() => setTab(id)}
            role="tab"
            type="button"
          >
            {t(label)}
          </button>
        ))}
      </div>
      <div key={tab} role="tabpanel">
        {TABS.find(([id]) => id === tab)?.[2]()}
      </div>
    </div>
  );
}
