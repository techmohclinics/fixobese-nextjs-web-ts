import { cookies } from "next/headers";
import { z } from "zod";
import env from "@/env";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { challengeSchema } from "@/lib/auth/types";
import { COOKIE } from "@/lib/auth/session-cookies";
import { staffCall } from "@/lib/auth/staff-call";
import { failFromError } from "@/lib/auth/route-helpers";
import { authCookieOptions } from "@/lib/security/cookies";

const requestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start") }),
  z.object({ action: z.literal("enable"), code: z.string().regex(/^\d{6}$/) }),
  z.object({
    action: z.literal("disable"),
    password: z.string().min(1).max(128),
  }),
]);

/**
 * 2-step verification on or off (auth.md "Portal: 2-step code on or off").
 * `start` also serves "Resend code"; the challenge id stays in an httpOnly
 * cookie. Disabling needs the password, which is only forwarded.
 */
export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("validation_error", 422);
  const input = parsed.data;
  const jar = await cookies();

  try {
    if (input.action === "start") {
      const { data, finish } = await staffCall<unknown>(
        "portal.security.two_step_start",
        {},
      );
      const challenge = challengeSchema.parse(data);
      const res = apiSuccess({
        maskedMobile: challenge.masked_mobile,
        expiresIn: challenge.expires_in,
        resendIn: challenge.resend_in,
      });
      res.cookies.set(
        COOKIE.twoStepChallenge,
        challenge.challenge_id,
        authCookieOptions(env.NEXT_PUBLIC_ENV, challenge.expires_in),
      );
      return finish(res);
    }
    if (input.action === "enable") {
      const challengeId = jar.get(COOKIE.twoStepChallenge)?.value;
      if (!challengeId) return apiFailure("otp_invalid", 400);
      const { finish } = await staffCall("portal.security.two_step_enable", {
        challenge_id: challengeId,
        code: input.code,
      });
      const res = apiSuccess({ twoStep: true });
      res.cookies.delete(COOKIE.twoStepChallenge);
      return finish(res);
    }
    const { finish } = await staffCall("portal.security.two_step_disable", {
      password: input.password,
    });
    return finish(apiSuccess({ twoStep: false }));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
