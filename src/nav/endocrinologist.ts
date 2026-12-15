import type { NavItem } from "@/lib/portal-nav";

/**
 * Endocrinologist portal configuration (END-001).
 *
 * Route table (all behind `requireSession("endocrinologist")` in the layout; any
 * other path under /endocrinologist is the not-found page):
 *   /endocrinologist                      My Patients (home)
 *   /endocrinologist/patients/[id]        Patient details (keeps My Patients active)
 *   /endocrinologist/consultations        Clinical / Consultations
 *   /endocrinologist/prescribe            Clinical / Prescribe & titrate
 *   /endocrinologist/wellbeing-flags      Clinical / Wellbeing flags
 *   /endocrinologist/referrals            Clinical / Referrals
 *   /endocrinologist/{medications,dosage-forms,prescription-dosage,
 *     prescription-duration,lab-tests}    Masters
 * Sign-in is the shared page; the account's role decides the portal (no picker).
 * Route paths are provisional until the portal URL structure is decided (OD-new-A).
 */
export const endocrinologistNav: NavItem[] = [
  {
    id: "my-patients",
    labelKey: "SHELL_NAV_MY_PATIENTS",
    href: "/endocrinologist",
    alsoActiveFor: ["/endocrinologist/patients", "/patients"],
    detailLabelKey: "ENDO_BREADCRUMB_PATIENT_DETAILS",
    home: true,
  },
  {
    id: "consultations",
    labelKey: "SHELL_NAV_CONSULTATIONS",
    href: "/endocrinologist/consultations",
    groupKey: "SHELL_NAV_GROUP_CLINICAL",
  },
  {
    id: "prescribe",
    labelKey: "SHELL_NAV_PRESCRIBE",
    href: "/endocrinologist/prescribe",
    groupKey: "SHELL_NAV_GROUP_CLINICAL",
  },
  {
    id: "wellbeing-flags",
    labelKey: "SHELL_NAV_WELLBEING_FLAGS",
    href: "/endocrinologist/wellbeing-flags",
    groupKey: "SHELL_NAV_GROUP_CLINICAL",
  },
  {
    id: "referrals",
    labelKey: "SHELL_NAV_REFERRALS",
    href: "/endocrinologist/referrals",
    groupKey: "SHELL_NAV_GROUP_CLINICAL",
  },
  {
    id: "medications",
    labelKey: "SHELL_NAV_MEDICATIONS",
    href: "/endocrinologist/medications",
    groupKey: "SHELL_NAV_GROUP_MASTERS",
  },
  {
    id: "dosage-forms",
    labelKey: "SHELL_NAV_DOSAGE_FORMS",
    href: "/endocrinologist/dosage-forms",
    groupKey: "SHELL_NAV_GROUP_MASTERS",
  },
  {
    id: "prescription-dosage",
    labelKey: "SHELL_NAV_PRESCRIPTION_DOSAGE",
    href: "/endocrinologist/prescription-dosage",
    groupKey: "SHELL_NAV_GROUP_MASTERS",
  },
  {
    id: "prescription-duration",
    labelKey: "SHELL_NAV_PRESCRIPTION_DURATION",
    href: "/endocrinologist/prescription-duration",
    groupKey: "SHELL_NAV_GROUP_MASTERS",
  },
  {
    id: "lab-tests",
    labelKey: "SHELL_NAV_LAB_TESTS",
    href: "/endocrinologist/lab-tests",
    groupKey: "SHELL_NAV_GROUP_MASTERS",
  },
];
