import type { NavItem } from "@/lib/portal-nav";

// Admin / Support (front desk) menu from the Figma "Admin home" sidebar.
// Routes are provisional until the portal URL structure is decided (OD-new-A).
export const adminNav: NavItem[] = [
  {
    id: "today",
    labelKey: "SHELL_NAV_TODAY",
    href: "/admin",
    home: true,
  },
  {
    id: "patients",
    labelKey: "SHELL_NAV_PATIENTS",
    href: "/admin/patients",
    alsoActiveFor: ["/patients"],
    groupKey: "SHELL_NAV_GROUP_PATIENTS",
  },
  {
    id: "counselling-sessions",
    labelKey: "SHELL_NAV_COUNSELLING_SESSIONS",
    href: "/admin/counselling-sessions",
    groupKey: "SHELL_NAV_GROUP_PATIENTS",
  },
  {
    id: "diet-gaps",
    labelKey: "SHELL_NAV_DIET_GAPS",
    href: "/admin/diet-gaps",
    groupKey: "SHELL_NAV_GROUP_PATIENTS",
  },
  {
    id: "patient-requests",
    labelKey: "SHELL_NAV_PATIENT_REQUESTS",
    href: "/admin/patient-requests",
    groupKey: "SHELL_NAV_GROUP_PATIENTS",
  },
  {
    id: "appointments",
    labelKey: "SHELL_NAV_APPOINTMENTS",
    href: "/admin/appointments",
    groupKey: "SHELL_NAV_GROUP_SCHEDULING",
  },
  {
    id: "online-visit-links",
    labelKey: "SHELL_NAV_ONLINE_VISIT_LINKS",
    href: "/admin/online-visit-links",
    groupKey: "SHELL_NAV_GROUP_SCHEDULING",
  },
  {
    id: "practitioner-schedules",
    labelKey: "SHELL_NAV_PRACTITIONER_SCHEDULES",
    href: "/admin/practitioner-schedules",
    groupKey: "SHELL_NAV_GROUP_SCHEDULING",
  },
  {
    id: "gym-coaches",
    labelKey: "SHELL_NAV_GYM_COACHES",
    href: "/admin/gym-coaches",
    groupKey: "SHELL_NAV_GROUP_SCHEDULING",
  },
  {
    id: "reminders-content",
    labelKey: "SHELL_NAV_REMINDERS_CONTENT",
    href: "/admin/reminders-content",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "flags",
    labelKey: "SHELL_NAV_FLAGS",
    href: "/admin/flags",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "activity-settings",
    labelKey: "SHELL_NAV_ACTIVITY_SETTINGS",
    href: "/admin/activity-settings",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "medication-settings",
    labelKey: "SHELL_NAV_MEDICATION_SETTINGS",
    href: "/admin/medication-settings",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "clinic-details",
    labelKey: "SHELL_NAV_CLINIC_DETAILS",
    href: "/admin/clinic-details",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "masters-prescriptions",
    labelKey: "SHELL_NAV_MASTERS_PRESCRIPTIONS",
    href: "/admin/masters-prescriptions",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
];
