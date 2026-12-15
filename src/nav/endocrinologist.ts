import type { NavItem } from "@/lib/portal-nav";

/**
 * Endocrinologist menu (END-001). URLs have no role prefix; every page checks the
 * session's roles and capabilities (`RouteGate`), and a route another role owns is
 * forbidden here:
 *   /home                          lands on My Patients
 *   /patients, /patients/[id]      My Patients and Patient details (shared pages)
 *   /consultations, /prescribe,
 *   /wellbeing-flags, /referrals   Clinical
 *   /medications, /dosage-forms,
 *   /prescription-dosage, /prescription-duration, /lab-tests   Masters
 * Sign-in is the shared page; the account's roles decide the menu (no picker).
 */
export const endocrinologistNav: NavItem[] = [
  {
    id: "my-patients",
    labelKey: "SHELL_NAV_MY_PATIENTS",
    href: "/patients",
    detailLabelKey: "ENDO_BREADCRUMB_PATIENT_DETAILS",
    home: true,
  },
  {
    id: "consultations",
    labelKey: "SHELL_NAV_CONSULTATIONS",
    href: "/consultations",
    groupKey: "SHELL_NAV_GROUP_CLINICAL",
  },
  {
    id: "prescribe",
    labelKey: "SHELL_NAV_PRESCRIBE",
    href: "/prescribe",
    groupKey: "SHELL_NAV_GROUP_CLINICAL",
  },
  {
    id: "wellbeing-flags",
    labelKey: "SHELL_NAV_WELLBEING_FLAGS",
    href: "/wellbeing-flags",
    groupKey: "SHELL_NAV_GROUP_CLINICAL",
  },
  {
    id: "referrals",
    labelKey: "SHELL_NAV_REFERRALS",
    href: "/referrals",
    groupKey: "SHELL_NAV_GROUP_CLINICAL",
  },
  {
    id: "medications",
    labelKey: "SHELL_NAV_MEDICATIONS",
    href: "/medications",
    groupKey: "SHELL_NAV_GROUP_MASTERS",
  },
  {
    id: "dosage-forms",
    labelKey: "SHELL_NAV_DOSAGE_FORMS",
    href: "/dosage-forms",
    groupKey: "SHELL_NAV_GROUP_MASTERS",
  },
  {
    id: "prescription-dosage",
    labelKey: "SHELL_NAV_PRESCRIPTION_DOSAGE",
    href: "/prescription-dosage",
    groupKey: "SHELL_NAV_GROUP_MASTERS",
  },
  {
    id: "prescription-duration",
    labelKey: "SHELL_NAV_PRESCRIPTION_DURATION",
    href: "/prescription-duration",
    groupKey: "SHELL_NAV_GROUP_MASTERS",
  },
  {
    id: "lab-tests",
    labelKey: "SHELL_NAV_LAB_TESTS",
    href: "/lab-tests",
    groupKey: "SHELL_NAV_GROUP_MASTERS",
  },
];
