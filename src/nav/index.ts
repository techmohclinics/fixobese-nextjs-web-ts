import type { NavItem } from "@/lib/portal-nav";
import type { PortalRole } from "@/lib/portal-role";
import { dietitianNav } from "@/nav/dietitian";
import { endocrinologistNav } from "@/nav/endocrinologist";
import { personalTrainerNav } from "@/nav/personal-trainer";

const NAVIGATION: Record<PortalRole, NavItem[]> = {
  dietitian: dietitianNav,
  endocrinologist: endocrinologistNav,
  personal_trainer: personalTrainerNav,
};

/** Menu for one role. Other roles' items are never part of the result. */
export function getNavigation(role: PortalRole) {
  return NAVIGATION[role];
}
