import type { LabelTranslator } from "@/types";

/**
 * Words for the Admin events the shared Comments & Activity panel will show (ADM-049, ERP B34).
 * An event type this function does not know reads "Updated the record", never the raw type.
 */
export type AdminEvent = {
  type: string;
  patient?: string;
  /** For assessment saves: the section numbers, for example "6, 7". */
  sections?: string;
  /** For set-active: the state in words, for example "active". */
  state?: string;
};

export function adminEventText(event: AdminEvent, t: LabelTranslator) {
  const patient = event.patient ?? "";
  switch (event.type) {
    case "patient_created":
      return t("ADMIN_ACTIVITY_EVENT_PATIENT_CREATED", { patient });
    case "app_link_sent":
      return t("ADMIN_ACTIVITY_EVENT_APP_LINK_SENT", { patient });
    case "assessment_sections":
      return t("ADMIN_ACTIVITY_EVENT_ASSESSMENT_SECTIONS", {
        sections: event.sections ?? "",
      });
    case "profile_changed":
      return t("ADMIN_ACTIVITY_EVENT_PROFILE_CHANGED");
    case "set_active":
      return t("ADMIN_ACTIVITY_EVENT_SET_ACTIVE", {
        patient,
        state: event.state ?? "",
      });
    default:
      return t("ADMIN_ACTIVITY_EVENT_UNKNOWN");
  }
}
