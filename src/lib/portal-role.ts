import type { UiLabelKey } from "@/types";

/**
 * Staff roles and their label keys. FRD synonyms map to these names:
 * "Nutritionist" -> Dietitian; "Gym coach" / "Gym trainer" -> Personal trainer.
 */
export const PORTAL_ROLES = [
  "dietitian",
  "endocrinologist",
  "personal_trainer",
] as const;

export type PortalRole = (typeof PORTAL_ROLES)[number];

export const PORTAL_ROLE_LABEL_KEY = {
  dietitian: "COMMON_ROLE_DIETITIAN",
  endocrinologist: "COMMON_ROLE_ENDOCRINOLOGIST",
  personal_trainer: "COMMON_ROLE_PERSONAL_TRAINER",
} as const satisfies Record<PortalRole, UiLabelKey>;

export type PortalRoleLabelKey = (typeof PORTAL_ROLE_LABEL_KEY)[PortalRole];
