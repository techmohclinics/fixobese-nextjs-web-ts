"use client";

import { Building2, ChevronDown } from "lucide-react";
import type { LabelTranslator } from "@/types";
import useUiLabels from "@/hooks/use-ui-label";

export type ShellClinic = { name: string; city: string };

/** "Clinic · City", or just the clinic name when the city is not known. */
export function clinicText(getUiLabel: LabelTranslator, clinic: ShellClinic) {
  return clinic.city
    ? getUiLabel("SHELL_CLINIC_ITEM", {
        clinic: clinic.name,
        city: clinic.city,
      })
    : clinic.name;
}

/** Clinic switcher for staff assigned to more than one clinic (native select: keyboard and screen-reader friendly). */
export default function ClinicSelect({
  clinics,
  onChange,
  value,
}: {
  clinics: ShellClinic[];
  value: number;
  onChange: (index: number) => void;
}) {
  const { getUiLabel } = useUiLabels();
  return (
    <div className="relative mt-1">
      <Building2
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
      />
      <select
        aria-label={getUiLabel("SHELL_CLINIC_SELECT_ARIA")}
        className="min-h-11 w-full appearance-none rounded-lg border border-[color:var(--profile-border)] bg-transparent py-2 pr-9 pl-9 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        onChange={(event) => onChange(Number(event.target.value))}
        value={value}
      >
        {clinics.map((clinic, index) => (
          <option
            className="text-foreground"
            key={`${clinic.name}-${clinic.city}`}
            value={index}
          >
            {clinicText(getUiLabel, clinic)}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
      />
    </div>
  );
}
