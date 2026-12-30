import { z } from "zod";
import { serviceKey } from "@/lib/service-key";

const usage = z.object({
  service: z.string(),
  trial: z.boolean(),
  included: z.number(),
  used: z.number(),
  left: z.number(),
});
const card = z.object({
  id: z.string(),
  package: z.string(),
  package_name: z.string(),
  months: z.number(),
  start_date: z.string(),
  end_date: z.string(),
  status: z.string(),
  ends_in_days: z.number().nullable(),
  // `dietitian_trial` is the new name; `nutritionist_trial` is sent beside it for one release.
  dietitian_trial: z.boolean().optional(),
  nutritionist_trial: z.boolean().optional(),
  completed_at: z.string().nullish(),
  completed_by_name: z.string().nullish(),
  trial_selectable: z.boolean(),
  trial_unavailable: z.string().nullable(),
  modified: z.string(),
  usage: z.array(usage),
});
const offered = z.object({
  id: z.string(),
  package_name: z.string(),
  months: z.number(),
});
const view = z.object({
  today: z.string(),
  actions: z.object({
    can_assign: z.boolean(),
    can_change_end_date: z.boolean(),
    can_set_trial: z.boolean(),
    // Decision 0135: Admin / Support (`package.complete`) only.
    can_complete: z.boolean().optional(),
    can_undo: z.boolean().optional(),
  }),
  current: card.nullable(),
  history: z.array(card),
  offered: z.array(offered),
});

/** Decision 0135: a package stays Active until it is marked completed or a newer one starts. */
export type PackageStatus = "Not started" | "Active" | "Completed";
export type PackageService = "endocrinologist" | "dietitian" | "gym_trainer";
export type PackageUsage = {
  service: PackageService | string;
  trial: boolean;
  included: number;
  used: number;
  left: number;
};
export type PackageCardData = {
  id: string;
  /** The package master it was copied from. */
  packageId: string;
  name: string;
  months: number;
  startDate: string;
  endDate: string;
  status: PackageStatus;
  /** Set only while Running; 0 on the last day. */
  endsInDays: number | null;
  dietitianTrial: boolean;
  /** UTC ISO; set once the package is Completed. */
  completedAt: string | null;
  completedByName: string | null;
  trialSelectable: boolean;
  /** The ERP's reason the trial can't be switched on; mapped to our own words in the card. */
  trialUnavailable: string | null;
  /** Sent back unchanged as `expectedModified` when the end date is changed. */
  modified: string;
  usage: PackageUsage[];
};
export type PackageView = {
  /** A clinic day: the default start of the Assign form. */
  today: string;
  actions: {
    canAssign: boolean;
    canChangeEndDate: boolean;
    canSetTrial: boolean;
    /** "Mark package completed": a package is open today and the caller holds `package.complete`. */
    canComplete: boolean;
    /** "Undo completion": the latest package is completed and no newer one exists. */
    canUndo: boolean;
  };
  current: PackageCardData | null;
  history: PackageCardData[];
  offered: { id: string; name: string; months: number }[];
};

// "Running" and "Ended" are the names before decision 0135.
const STATUS: Record<string, PackageStatus> = {
  "Not started": "Not started",
  Active: "Active",
  Running: "Active",
  Completed: "Completed",
  Ended: "Completed",
};
const toCard = (c: z.infer<typeof card>): PackageCardData => ({
  id: c.id,
  packageId: c.package,
  name: c.package_name,
  months: c.months,
  startDate: c.start_date,
  endDate: c.end_date,
  status: STATUS[c.status] ?? "Active",
  endsInDays: c.ends_in_days,
  dietitianTrial: c.dietitian_trial ?? c.nutritionist_trial ?? false,
  completedAt: c.completed_at ?? null,
  completedByName: c.completed_by_name ?? null,
  trialSelectable: c.trial_selectable,
  trialUnavailable: c.trial_unavailable,
  modified: c.modified,
  // A row with nothing included is never listed (it could only show "0 of 0").
  usage: c.usage
    .filter((u) => u.included > 0)
    .map((u) => ({ ...u, service: serviceKey(u.service) })),
});

/** `portal.patient_packages.*`: the refreshed card, the history and what may be assigned. */
export const mapPackageView = (data: unknown): PackageView => {
  const d = view.parse(data);
  return {
    today: d.today,
    actions: {
      canAssign: d.actions.can_assign,
      canChangeEndDate: d.actions.can_change_end_date,
      canSetTrial: d.actions.can_set_trial,
      canComplete: d.actions.can_complete ?? false,
      canUndo: d.actions.can_undo ?? false,
    },
    current: d.current ? toCard(d.current) : null,
    history: d.history.map(toCard),
    offered: d.offered.map((o) => ({
      id: o.id,
      name: o.package_name,
      months: o.months,
    })),
  };
};

export const mapEndDate = (data: unknown): string =>
  z.object({ end_date: z.string() }).parse(data).end_date;

/** The label key for a usage row; the ERP's own `label` is never shown (staff say Dietitian and Personal trainer). */
export const usageLabelKey = (u: Pick<PackageUsage, "service" | "trial">) =>
  u.service === "endocrinologist"
    ? ("ADMIN_PROFILE_PACKAGE_USAGE_ENDO" as const)
    : u.service === "dietitian"
      ? u.trial
        ? ("ADMIN_PROFILE_PACKAGE_USAGE_DIETITIAN_TRIAL" as const)
        : ("ADMIN_PROFILE_PACKAGE_USAGE_DIETITIAN" as const)
      : u.trial
        ? ("ADMIN_PROFILE_PACKAGE_USAGE_TRAINER_TRIAL" as const)
        : ("ADMIN_PROFILE_PACKAGE_USAGE_TRAINER" as const);

/** The three reasons the ERP gives for a trial that can't be switched on, as our label keys. */
export const trialReasonKey = (reason: string | null) =>
  !reason
    ? null
    : /ended|completed/i.test(reason)
      ? ("ADMIN_PACKAGE_TRIAL_REASON_ENDED" as const)
      : /already used/i.test(reason)
        ? ("ADMIN_PACKAGE_TRIAL_REASON_USED" as const)
        : ("ADMIN_PACKAGE_TRIAL_REASON_NONE" as const);

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
/** A clinic day `2027-02-28` as `28 Feb 2027` (no time zone: it is a date, not an instant). */
export const packageDay = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d} ${MONTHS[Number(m) - 1]} ${y}` : iso;
};
