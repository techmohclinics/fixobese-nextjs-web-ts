import type { LabelTranslator } from "@/types";

/**
 * The words for an ERP refusal the scheduling routes pass on as a stable code (ADM-050).
 * Returns null for anything else, so the caller can fall back to the generic error text.
 */
export function refusalText(
  failure: unknown,
  t: LabelTranslator,
): string | null {
  const { code, details } = failure as {
    code?: string;
    details?: { current?: string; status?: string; reason?: string };
  };
  switch (code) {
    case "slot_taken":
      // Guide v5 (W9): why the time is not free. Anything else keeps the plain message.
      switch (details?.reason) {
        case "blocked":
          return t("ADMIN_SCHED_ERROR_SLOT_BLOCKED");
        case "closed":
          return t("ADMIN_SCHED_ERROR_SLOT_CLOSED");
        case "past":
          return t("ADMIN_SCHED_ERROR_SLOT_PAST");
        case "mode":
          return t("ADMIN_SCHED_ERROR_SLOT_MODE");
        default:
          return t("ADMIN_SCHED_ERROR_SLOT_TAKEN");
      }
    case "package_completed":
      return t("ADMIN_SCHED_ERROR_PACKAGE_COMPLETED");
    case "no_nutritionist":
    case "no_dietitian":
      return t("ADMIN_SCHED_ERROR_NO_NUTRITIONIST");
    case "visit_not_open":
      return t("ADMIN_SCHED_ERROR_VISIT_NOT_OPEN");
    case "visit_not_started":
      return t("ADMIN_SCHED_ERROR_VISIT_NOT_STARTED");
    case "outcome_recorded":
      return t("ADMIN_SCHED_ERROR_OUTCOME_RECORDED", {
        current: details?.current ?? "",
      });
    case "not_online":
      return t("ADMIN_SCHED_ERROR_NOT_ONLINE");
    case "no_meeting_link":
      return t("ADMIN_SCHED_ERROR_NO_MEETING_LINK");
    case "callback_not_open":
      return t("ADMIN_SCHED_ERROR_CALLBACK_NOT_OPEN", {
        status: details?.status ?? "",
      });
    case "no_visits_left":
      return t("ADMIN_SCHED_ERROR_NO_VISITS_LEFT");
    case "pair_required":
      return t("ADMIN_SCHED_ERROR_PAIR_REQUIRED");
    case "session_request_not_open":
      return t("ADMIN_TRAINER_REQUESTS_NOT_OPEN", {
        status: details?.status ?? "",
      });
    case "workout_plan_not_running":
      return t("ADMIN_PLAN_NOT_RUNNING");
    case "workout_plan_ended":
      return t("ADMIN_PLAN_ALREADY_ENDED");
    case "conflict":
      return t("ERR_CONFLICT");
    default:
      return null;
  }
}
