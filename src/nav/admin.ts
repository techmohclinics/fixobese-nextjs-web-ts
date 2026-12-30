import type { NavItem } from "@/lib/portal-nav";

// Admin / Support (front desk) menu from the Figma "Admin home" sidebar.
// URLs have no role prefix: one set of routes for every portal, access by role and capability.
// The Super-admin works in the ERP's own portal, so there is no Administration group.
// Each item names the capability code(s) that draw it (ADM-005); the route guard
// uses the same table. Never compare role names here (AC-7).
// Open question 4: "Reminders & content" and "Clinic details" have no code in the
// catalogue yet, so they are shown to every Admin-portal user until one is added.
export const adminNav: NavItem[] = [
  {
    id: "today",
    labelKey: "SHELL_NAV_TODAY",
    href: "/home",
    home: true,
  },
  {
    id: "patients",
    capability: ["patient.view"],
    labelKey: "SHELL_NAV_PATIENTS",
    href: "/patients",
    // The assessment record opens from a patient row, so Patients stays highlighted.
    alsoActiveFor: ["/onboarding"],
    groupKey: "SHELL_NAV_GROUP_PATIENTS",
  },
  {
    id: "counselling-sessions",
    capability: ["callback.work"],
    labelKey: "SHELL_NAV_COUNSELLING_SESSIONS",
    href: "/counselling-sessions",
    groupKey: "SHELL_NAV_GROUP_PATIENTS",
  },
  {
    id: "diet-gaps",
    capability: ["diet_gaps.view"],
    labelKey: "SHELL_NAV_DIET_GAPS",
    href: "/diet-gaps",
    groupKey: "SHELL_NAV_GROUP_PATIENTS",
  },
  {
    id: "patient-requests",
    capability: ["request.work"],
    labelKey: "SHELL_NAV_PATIENT_REQUESTS",
    href: "/patient-requests",
    groupKey: "SHELL_NAV_GROUP_PATIENTS",
  },
  {
    id: "gym-trainer-requests",
    capability: ["session_request.work"],
    labelKey: "SHELL_NAV_TRAINER_REQUESTS",
    href: "/gym-trainer-requests",
    groupKey: "SHELL_NAV_GROUP_PATIENTS",
  },
  {
    id: "appointments",
    capability: ["appointment.view"],
    labelKey: "SHELL_NAV_APPOINTMENTS",
    href: "/appointments",
    groupKey: "SHELL_NAV_GROUP_SCHEDULING",
  },
  {
    id: "online-visit-links",
    capability: ["appointment.view"],
    labelKey: "SHELL_NAV_ONLINE_VISIT_LINKS",
    href: "/online-visit-links",
    groupKey: "SHELL_NAV_GROUP_SCHEDULING",
  },
  {
    id: "practitioner-schedules",
    capability: ["masters.practitioners"],
    labelKey: "SHELL_NAV_PRACTITIONER_SCHEDULES",
    href: "/practitioner-schedules",
    groupKey: "SHELL_NAV_GROUP_SCHEDULING",
  },
  {
    id: "gym-coaches",
    capability: ["trainer.assign"],
    labelKey: "SHELL_NAV_GYM_COACHES",
    href: "/personal-trainers",
    groupKey: "SHELL_NAV_GROUP_SCHEDULING",
  },
  {
    id: "reminders-content",
    labelKey: "SHELL_NAV_REMINDERS_CONTENT",
    href: "/reminders-content",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "flags",
    capability: ["wellbeing_flag.escalate"],
    labelKey: "SHELL_NAV_FLAGS",
    href: "/flags",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "activity-settings",
    // Reading needs the view capability; saving is checked by the screen and the ERP.
    capability: ["settings.activity_view", "settings.activity"],
    labelKey: "SHELL_NAV_ACTIVITY_SETTINGS",
    href: "/activity-settings",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "medication-settings",
    capability: ["medication_settings.view"],
    labelKey: "SHELL_NAV_MEDICATION_SETTINGS",
    href: "/medication-settings",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "clinic-details",
    labelKey: "SHELL_NAV_CLINIC_DETAILS",
    href: "/clinic-details",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "packages",
    capability: ["package.edit"],
    labelKey: "SHELL_NAV_PACKAGES",
    href: "/packages",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "diet-templates",
    capability: ["masters.diet_templates"],
    labelKey: "SHELL_NAV_DIET_TEMPLATES",
    href: "/diet-templates",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "exercise-masters",
    capability: ["masters.exercises"],
    labelKey: "SHELL_NAV_EXERCISE_MASTERS",
    href: "/exercise-masters",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "medicine-slots",
    capability: ["medicine_slots.view"],
    labelKey: "SHELL_NAV_MEDICINE_SLOTS",
    href: "/medicine-slots",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
  {
    id: "masters-prescriptions",
    capability: ["masters.medications"],
    labelKey: "SHELL_NAV_MASTERS_PRESCRIPTIONS",
    href: "/masters-prescriptions",
    groupKey: "SHELL_NAV_GROUP_CLINIC",
  },
];
