"use client";

import useUiLabels from "@/hooks/use-ui-label";
import type {
  PackageOptions,
  PackageRow,
  PackageService,
} from "@/lib/masters/packages";
import { PACKAGE_SERVICES } from "@/lib/masters/packages";
import type { PlainUiLabelKey } from "@/types";
import Badge from "@/components/ui/badge";
import Checkbox from "@/components/ui/checkbox";
import Input from "@/components/ui/input";
import TextField from "@/components/ui/text-field";
import MasterPage from "@/components/masters/master-page";
import { StatusRow } from "@/components/masters/master-fields";

type Draft = {
  name: string;
  months: string;
  clinics: string[];
  /** Typed numbers per service; empty text counts as 0. */
  services: Record<PackageService, { sessions: string; trials: string }>;
  active: boolean;
};

const blankServices = () =>
  Object.fromEntries(
    PACKAGE_SERVICES.map((s) => [s, { sessions: "", trials: "" }]),
  ) as Draft["services"];
const EMPTY: Draft = {
  name: "",
  months: "",
  clinics: [],
  services: blankServices(),
  active: true,
};
const EMPTY_OPTIONS: PackageOptions = { clinics: [], services: [] };
const select = (data: { rows: PackageRow[]; options: PackageOptions }) => data;

const SERVICE_LABEL: Record<PackageService, PlainUiLabelKey> = {
  endocrinologist: "COMMON_ROLE_ENDOCRINOLOGIST",
  nutritionist: "ADMIN_PACKAGE_SERVICE_NUTRITIONIST",
  gym_trainer: "ADMIN_PACKAGE_SERVICE_GYM_TRAINER",
};

/** Whole number text (empty = 0) within 0..max, or null when it is not valid. */
const count = (text: string, max: number) => {
  const t = text.trim();
  if (t === "") return 0;
  return /^\d+$/.test(t) && Number(t) <= max ? Number(t) : null;
};

/** Packages master (ADM-076, ADM-077): what a package includes and how long it lasts; no price. */
export default function PackagesMaster() {
  const { getUiLabel: t } = useUiLabels();
  return (
    <MasterPage<PackageRow, Draft, PackageOptions>
      base="/api/masters/packages"
      canDelete={false}
      columns={() => [
        {
          id: "name",
          header: "ADMIN_PACKAGES_COLUMN_NAME",
          cell: (r) => r.name,
          sortValue: (r) => r.name.toLowerCase(),
        },
        {
          id: "clinics",
          header: "ADMIN_PACKAGES_COLUMN_CLINICS",
          cell: (r) =>
            [
              r.clinics.map((c) => c.name).join(", "),
              r.otherClinics
                ? t("ADMIN_PACKAGES_OTHER_CLINICS", { n: r.otherClinics })
                : "",
            ]
              .filter(Boolean)
              .join(" · "),
        },
        {
          id: "months",
          header: "ADMIN_PACKAGES_COLUMN_DURATION",
          cell: (r) => t("ADMIN_PACKAGES_MONTHS", { n: r.months }),
          sortValue: (r) => r.months,
        },
        {
          id: "services",
          header: "ADMIN_PACKAGES_COLUMN_SERVICES",
          cell: (r) =>
            r.services
              .map((s) =>
                [
                  s.sessions
                    ? t("ADMIN_PACKAGES_SESSIONS_COUNT", {
                        label: s.label,
                        n: s.sessions,
                      })
                    : s.label,
                  s.freeTrials
                    ? t("ADMIN_PACKAGES_TRIALS_COUNT", { n: s.freeTrials })
                    : "",
                ]
                  .filter(Boolean)
                  .join(" · "),
              )
              .join("; "),
        },
        {
          id: "status",
          header: "ENDO_MASTER_STATUS_COLUMN",
          cell: (r) => (
            <Badge variant={r.active ? "info" : "neutral"}>
              {t(
                r.active
                  ? "ENDO_MASTER_STATUS_ACTIVE"
                  : "ENDO_MASTER_STATUS_INACTIVE",
              )}
            </Badge>
          ),
          sortValue: (r) => (r.active ? 0 : 1),
        },
      ]}
      emptyDraft={EMPTY}
      emptyOptions={EMPTY_OPTIONS}
      fields={({ busy, draft, editing, errors, options, setDraft }) => {
        const locked = editing ? !editing.canEdit : false;
        const chosen = options.clinics.filter((c) =>
          draft.clinics.includes(c.id),
        );
        return (
          <>
            {locked ? (
              <p className="text-sm text-muted-foreground" role="status">
                {t("ADMIN_PACKAGE_READ_ONLY_NOTE")}
              </p>
            ) : null}
            <TextField
              aria-required="true"
              disabled={busy || locked}
              errorMessage={errors.name}
              labelKey="ADMIN_PACKAGE_NAME_LABEL"
              maxLength={60}
              name="name"
              onChange={(e) => setDraft({ name: e.target.value })}
              placeholderKey="ADMIN_PACKAGE_NAME_PLACEHOLDER"
              required
              value={draft.name}
            />
            <fieldset
              className="grid gap-2 border-0 p-0"
              disabled={busy || locked}
            >
              <legend className="text-sm font-medium">
                {t("ADMIN_PACKAGE_CLINICS_LABEL")}
              </legend>
              {options.clinics.map((c) => (
                <Checkbox
                  checked={draft.clinics.includes(c.id)}
                  key={c.id}
                  label={c.name}
                  onChange={(e) =>
                    setDraft({
                      clinics: e.target.checked
                        ? [...draft.clinics, c.id]
                        : draft.clinics.filter((id) => id !== c.id),
                    })
                  }
                />
              ))}
              {errors.clinics ? (
                <p className="text-sm text-destructive" role="alert">
                  {errors.clinics}
                </p>
              ) : null}
            </fieldset>
            <TextField
              aria-required="true"
              disabled={busy || locked}
              errorMessage={errors.months}
              inputMode="numeric"
              labelKey="ADMIN_PACKAGE_DURATION_LABEL"
              name="months"
              onChange={(e) => setDraft({ months: e.target.value })}
              placeholderKey="ADMIN_PACKAGE_DURATION_PLACEHOLDER"
              required
              value={draft.months}
            />
            <fieldset
              className="grid gap-2 border-0 p-0"
              disabled={busy || locked}
            >
              <legend className="text-sm font-medium">
                {t("ADMIN_PACKAGE_SERVICES_LABEL")}
              </legend>
              {PACKAGE_SERVICES.map((service) => {
                // A service can be added only where a practitioner of that role works (all chosen clinics' staff).
                const staffed = chosen.some((c) =>
                  c.services.includes(service),
                );
                const row = draft.services[service];
                const used =
                  (row.sessions.trim() !== "" && row.sessions !== "0") ||
                  (row.trials.trim() !== "" && row.trials !== "0");
                const blocked = !staffed && !used;
                return (
                  <div className="grid gap-1" key={service}>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="w-40 text-sm">
                        {t(SERVICE_LABEL[service])}
                      </span>
                      <label className="flex items-center gap-1 text-sm">
                        {t("ADMIN_PACKAGE_SESSIONS_LABEL")}
                        <Input
                          className="w-20"
                          disabled={blocked}
                          inputMode="numeric"
                          onChange={(e) =>
                            setDraft({
                              services: {
                                ...draft.services,
                                [service]: { ...row, sessions: e.target.value },
                              },
                            })
                          }
                          placeholder="0"
                          value={row.sessions}
                        />
                      </label>
                      <label className="flex items-center gap-1 text-sm">
                        {t("ADMIN_PACKAGE_TRIAL_LABEL")}
                        <Input
                          className="w-20"
                          disabled={blocked}
                          inputMode="numeric"
                          onChange={(e) =>
                            setDraft({
                              services: {
                                ...draft.services,
                                [service]: { ...row, trials: e.target.value },
                              },
                            })
                          }
                          placeholder="0"
                          value={row.trials}
                        />
                      </label>
                    </div>
                    {blocked ? (
                      <p className="text-xs text-muted-foreground">
                        {t("ADMIN_PACKAGE_SERVICE_NO_PRACTITIONER")}
                      </p>
                    ) : null}
                  </div>
                );
              })}
              {errors.services ? (
                <p className="text-sm text-destructive" role="alert">
                  {errors.services}
                </p>
              ) : null}
            </fieldset>
            <StatusRow
              active={draft.active}
              disabled={busy || locked}
              onChange={(active) => setDraft({ active })}
            />
          </>
        );
      }}
      getName={(r) => r.name}
      labels={{
        title: "ADMIN_PACKAGES_TITLE",
        subtitle: "ADMIN_PACKAGES_SUBTITLE",
        usedIn: "ADMIN_PACKAGES_USED_IN",
        addButton: "ADMIN_PACKAGES_ADD_BUTTON",
        addTitle: "ADMIN_PACKAGE_FORM_TITLE_NEW",
        editTitle: "ADMIN_PACKAGE_FORM_TITLE_EDIT",
        empty: "ADMIN_PACKAGES_EMPTY",
      }}
      select={select as never}
      toBody={(draft, row) => ({
        ...(row ? { id: row.id, modified: row.modified } : {}),
        name: draft.name.trim(),
        months: Number(draft.months),
        clinics: draft.clinics,
        services: PACKAGE_SERVICES.map((service) => ({
          service,
          sessions: count(draft.services[service].sessions, 50) ?? 0,
          freeTrials: count(draft.services[service].trials, 3) ?? 0,
        })),
        active: draft.active,
      })}
      toDraft={(row) => ({
        name: row.name,
        months: String(row.months),
        // A Clinic Admin sees only their own clinics; the rest are kept by the ERP.
        clinics: row.clinics.map((c) => c.id),
        services: Object.fromEntries(
          PACKAGE_SERVICES.map((s) => {
            const found = row.services.find((x) => x.service === s);
            return [
              s,
              {
                sessions: found ? String(found.sessions) : "",
                trials: found ? String(found.freeTrials) : "",
              },
            ];
          }),
        ) as Draft["services"],
        active: row.active,
      })}
      validate={(draft) => {
        const errors: Record<string, string> = {};
        if (!draft.name.trim() || draft.name.trim().length > 60)
          errors.name = t("ADMIN_PACKAGE_NAME_ERROR");
        if (!draft.clinics.length)
          errors.clinics = t("ADMIN_PACKAGE_CLINICS_ERROR");
        const months = Number(draft.months);
        if (!/^\d+$/.test(draft.months.trim()) || months < 1 || months > 24)
          errors.months = t("ADMIN_PACKAGE_DURATION_ERROR");
        let any = false;
        let bad = false;
        for (const service of PACKAGE_SERVICES) {
          const sessions = count(draft.services[service].sessions, 50);
          const trials = count(draft.services[service].trials, 3);
          if (sessions === null || trials === null) bad = true;
          else if (sessions > 0 || trials > 0) any = true;
        }
        if (bad || !any)
          errors.services = t(
            bad
              ? "ADMIN_PACKAGE_SERVICES_RANGE_ERROR"
              : "ADMIN_PACKAGE_SERVICES_ERROR",
          );
        return Object.keys(errors).length ? errors : null;
      }}
    />
  );
}
