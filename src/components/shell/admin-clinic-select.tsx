"use client";

import { Building2, ChevronDown } from "lucide-react";
import useUiLabels from "@/hooks/use-ui-label";
import {
  ALL_CLINICS,
  offersAll,
  type ClinicScopeKind,
  type ContextClinic,
} from "@/lib/clinic-context";

/**
 * Admin clinic context: one clinic = its name (no selector); several = a selector with
 * "All my clinics" (Admin) or "All clinics" (Super-admin). A clinic that is not live says so.
 */
export default function AdminClinicSelect({
  clinics,
  kind,
  onChange,
  value,
}: {
  clinics: ContextClinic[];
  kind: ClinicScopeKind;
  value: string;
  onChange: (value: string) => void;
}) {
  const { getUiLabel } = useUiLabels();
  const text = (c: ContextClinic) =>
    c.isLive
      ? c.name
      : getUiLabel("ADMIN_CLINIC_OPTION_NOT_LIVE", { clinic: c.name });

  if (!offersAll(kind, clinics.length) && clinics.length === 1) {
    const only = clinics[0];
    return (
      <p className="mt-1 flex items-center gap-2 rounded-lg border border-[color:var(--profile-border)] px-3 py-2 text-sm">
        <span>{only.name}</span>
        {only.isLive ? null : (
          <span className="rounded-full border border-[color:var(--profile-border)] px-2 text-xs">
            {getUiLabel("ADMIN_CLINIC_NOT_LIVE_BADGE")}
          </span>
        )}
      </p>
    );
  }
  return (
    <div className="relative mt-1">
      <Building2
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
      />
      <select
        aria-label={getUiLabel("ADMIN_CLINIC_SELECTOR_ARIA")}
        className="min-h-11 w-full appearance-none rounded-lg border border-[color:var(--profile-border)] bg-transparent py-2 pr-9 pl-9 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        <option className="text-foreground" value={ALL_CLINICS}>
          {getUiLabel(
            kind === "all"
              ? "ADMIN_CLINIC_ALL_OPTION"
              : "ADMIN_CLINIC_ALL_MINE_OPTION",
          )}
        </option>
        {clinics.map((c) => (
          <option className="text-foreground" key={c.id} value={c.id}>
            {text(c)}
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
