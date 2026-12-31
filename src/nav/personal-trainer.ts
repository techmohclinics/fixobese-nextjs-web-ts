import type { NavItem } from "@/lib/portal-nav";

// Route paths are provisional until the portal URL structure is decided (OD-new-A).
export const personalTrainerNav: NavItem[] = [
  { id: "today", labelKey: "SHELL_NAV_TODAY", href: "/home", home: true },
  {
    id: "my-patients",
    labelKey: "SHELL_NAV_MY_PATIENTS",
    href: "/patients",
  },
  {
    id: "plan-builder",
    labelKey: "SHELL_NAV_PLAN_BUILDER",
    href: "/plan-builder",
  },
  {
    id: "exercise-library",
    labelKey: "SHELL_NAV_EXERCISE_LIBRARY",
    href: "/exercise-library",
  },
  {
    id: "weekly-availability",
    labelKey: "SHELL_NAV_WEEKLY_AVAILABILITY",
    href: "/weekly-availability",
  },
  {
    id: "session-dates",
    labelKey: "SHELL_NAV_SESSION_DATES",
    href: "/session-dates",
  },
];
