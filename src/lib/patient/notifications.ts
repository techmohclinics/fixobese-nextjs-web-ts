import { z } from "zod";

const choice = z.object({
  category: z.string(),
  group: z.string().nullable(),
  label: z.string(),
  on: z.boolean(),
});
export type NotificationChoice = {
  category: string;
  group: string | null;
  label: string;
  on: boolean;
};
export type NotificationsCard = {
  pushOn: boolean;
  choices: NotificationChoice[];
  /** Null: nothing records it yet (the ERP always sends null today). */
  researchConsent: boolean | null;
};

/**
 * The `notifications` card of `portal.profile_settings.profile_settings`: what the patient set
 * in the app, read only. `null` when the user lacks `notification_choice.view`. The other
 * cards of that answer are not passed on (the tab has its own sources for them).
 */
export const mapNotificationsCard = (
  data: unknown,
): NotificationsCard | null => {
  const d = z
    .object({
      notifications: z
        .object({
          push_on: z.boolean(),
          choices: z.array(choice),
          research_consent: z.boolean().nullable(),
        })
        .nullable(),
    })
    .parse(data);
  const n = d.notifications;
  return n
    ? {
        pushOn: n.push_on,
        choices: n.choices,
        researchConsent: n.research_consent,
      }
    : null;
};
