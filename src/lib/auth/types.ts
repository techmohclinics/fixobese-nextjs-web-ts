import { z } from "zod";

/** Response shapes from auth.md. Unknown fields are ignored; missing ones fail closed. */
export const challengeSchema = z.object({
  challenge_id: z.string().min(1),
  masked_mobile: z.string(),
  expires_in: z.number(),
  resend_in: z.number(),
});

export const meSchema = z.object({
  user: z.object({ id: z.string(), email: z.string(), full_name: z.string() }),
  staff: z
    .object({
      id: z.string(),
      mobile: z.string().nullish(),
      practitioner: z.string().nullish(),
      two_step: z.boolean().nullish(),
    })
    .nullish(),
  roles: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      scope_type: z.string().nullish(),
    }),
  ),
  clinics: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      code: z.string().nullish(),
      city: z.string().nullish(),
      is_live: z.boolean().nullish(),
      /** Live, open today and between opening and closing time, in clinic time, when `me` was made. */
      open_now: z.boolean().nullish(),
    }),
  ),
  capabilities: z.array(z.string()),
  scope: z
    .object({ all_patients: z.boolean(), types: z.array(z.string()) })
    .nullish(),
});
export type Me = z.infer<typeof meSchema>;

export const tokensSchema = z.object({
  access_token: z.string().min(1),
  access_expires_in: z.number(),
  refresh_token: z.string().min(1),
  refresh_expires_in: z.number(),
});
export type Tokens = z.infer<typeof tokensSchema>;

export const verifySchema = tokensSchema.extend({
  keep_signed_in: z.boolean().optional(),
  me: meSchema,
});
export const inviteSchema = z.object({
  full_name: z.string(),
  email: z.string(),
  roles: z.array(z.string()),
});
