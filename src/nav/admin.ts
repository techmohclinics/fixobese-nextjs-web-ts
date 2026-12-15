import type { NavItem } from "@/lib/portal-nav";

// Admin / Support (front desk) menu from the Figma "Admin home" sidebar.
// Routes are provisional until the portal URL structure is decided (OD-new-A).
// Each item names the capability code(s) that draw it (ADM-005); the route guard
// uses the same table. Never compare role names here (AC-7).
// Open question 4: "Reminders & content" and "Clinic details" have no code in the
// catalogue yet, so they are shown to every Admin-portal user until one is added.
export const adminNav: NavItem[] = [
  {
    id: "today",
    labelKey: "SHELL_NAV_TODAY",
    href: "/admin",
    home: true,
  },
  {
    id: "patients",
    capability: ["patient.view"],
    labelKey: "SHELL_NAV_PATIENTS",
    href: "/admin/patients",
    alsoActiveFor: ["/patients"],
    groupKey: "SHELL_NAV_GROUP_PATIENTS",
  },
  {
    id: "counselling-sessions",
    capability: ["callback.work"],
    labelKey: "SHELL_NAV_COUNSELLING_SESSIONS",
    href: "/admin/counselling-sessions",
    groupKey: "SHELL_NAV_GROUP_PATIENTS",
  },
  {
    id: "diet-gaps",
    capability: ["food_log.view"],
    labelKey: "SHELL_NAV_DIET_GAPS",
    href: "/admin/diet-gaps",
    groupKey: "SHELL_NAV_GROUP_PATIENTS",
  },
  {
    id: "patient-requests",
    capability: ["request.work"],
    labelKey: "SHELL_NAV_PATIENT_REQUESTS",
    href: "/admin/patient-requests",
    groupKey: "SHELL_NAV_GROUP_PATIENTS",
  },
  {
    id: "appointments",
    capability: ["appointment.view"],
    labelKey: "SHELL_NAV_APPOINTMENTS",
    href: "/admin/appointments",
    groupKey: "SHELL_NAV_GROUP_SCHEDULING",
  },
  {
    id: "online-visit-links",
    capability: ["appointment.view"],
    labelKey: "SHELL_NAV_ONLINE_VISIT_LINKS",
    href: "/admin/online-visit-links",
    groupKey: "SHELL_NAV_GROUP_SCHEDULING",
  },
  {
    id: "practitioner-schedules",
    capability: ["masters.practitioners"],
    labelKey: "SHELL_NAV_PRACTITIONER_SCHEDULES",
    href: "/admin/practitioner-schedules",
    groupKey: "SHELL_NAV_GROUP_SCHEDULING",
  },
  {
    id: "gym-coaches",
    capability: ["trainer.assign"],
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
    capability: ["wellbeing_flag.escalate"],
    labelKey: "SHELL_NAV_FLAGS",
    href: "/admin/flags",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "activity-settings",
    capability: ["settings.activity"],
    labelKey: "SHELL_NAV_ACTIVITY_SETTINGS",
    href: "/admin/activity-settings",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "medication-settings",
    capability: ["settings.medication"],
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
    capability: ["masters.medications"],
    labelKey: "SHELL_NAV_MASTERS_PRESCRIPTIONS",
    href: "/admin/masters-prescriptions",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "staff-clinics",
    labelKey: "ADMIN_NAV_STAFF_CLINICS",
    href: "/admin/staff-clinics",
    groupKey: "ADMIN_NAV_GROUP_ADMINISTRATION",
    capability: ["masters.staff_clinics"],
  },
  {
    id: "privacy-consent",
    labelKey: "ADMIN_NAV_PRIVACY_CONSENT",
    href: "/admin/privacy-consent",
    groupKey: "ADMIN_NAV_GROUP_ADMINISTRATION",
    capability: ["settings.privacy"],
  },
];
