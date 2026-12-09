import type { NavItem } from "@/lib/portal-nav";

// Route paths are provisional until the portal URL structure is decided (OD-new-A).
export const dietitianNav: NavItem[] = [
  {
    id: "diet-tracking",
    labelKey: "SHELL_NAV_DIET_TRACKING",
    href: "/dietitian",
    home: true,
  },
  {
    id: "my-patients",
    labelKey: "SHELL_NAV_MY_PATIENTS",
    href: "/dietitian/patients",
    alsoActiveFor: ["/patients"],
  },
  {
    id: "consultations",
    labelKey: "SHELL_NAV_CONSULTATIONS",
    href: "/dietitian/consultations",
    groupKey: "SHELL_NAV_GROUP_NUTRITION",
  },
  {
    id: "macro-targets",
    labelKey: "SHELL_NAV_MACRO_TARGETS",
    href: "/dietitian/macro-targets",
    groupKey: "SHELL_NAV_GROUP_NUTRITION",
  },
  {
    id: "diet-plans",
    labelKey: "SHELL_NAV_DIET_PLANS",
    href: "/dietitian/diet-plans",
    groupKey: "SHELL_NAV_GROUP_NUTRITION",
  },
  {
    id: "diet-templates",
    labelKey: "SHELL_NAV_DIET_TEMPLATES",
    href: "/dietitian/diet-templates",
    groupKey: "SHELL_NAV_GROUP_MASTERS",
  },
];
