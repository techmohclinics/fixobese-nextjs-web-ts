import { z } from "zod";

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
  nutritionist_trial: z.boolean(),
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
  }),
  current: card.nullable(),
  history: z.array(card),
  offered: z.array(offered),
});

export type PackageStatus = "Not started" | "Running" | "Ended";
export type PackageService = "endocrinologist" | "nutritionist" | "gym_trainer";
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
  nutritionistTrial: boolean;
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
  };
  current: PackageCardData | null;
  history: PackageCardData[];
  offered: { id: string; name: string; months: number }[];
};

const STATUS: PackageStatus[] = ["Not started", "Running", "Ended"];
const toCard = (c: z.infer<typeof card>): PackageCardData => ({
  id: c.id,
  packageId: c.package,
  name: c.package_name,
  months: c.months,
  startDate: c.start_date,
  endDate: c.end_date,
  status: STATUS.find((s) => s === c.status) ?? "Running",
  endsInDays: c.ends_in_days,
  nutritionistTrial: c.nutritionist_trial,
  trialSelectable: c.trial_selectable,
  trialUnavailable: c.trial_unavailable,
  modified: c.modified,
  // A row with nothing included is never listed (it could only show "0 of 0").
  usage: c.usage.filter((u) => u.included > 0),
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
    : u.service === "nutritionist"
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
    : /ended/i.test(reason)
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
