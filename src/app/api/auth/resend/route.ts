import { z } from "zod";
import { apiSuccess, apiFailure } from "@/lib/api/response";
import { erpV1 } from "@/lib/erp";
import { challengeSchema } from "@/lib/auth/types";
import { readTokens, setChallenge } from "@/lib/auth/session-cookies";
import { failFromError } from "@/lib/auth/route-helpers";

export async function POST() {
  const { challenge, portal } = await readTokens();
  if (!challenge || !portal) return apiFailure("unauthenticated", 401);
  try {
    const { data } = await erpV1<unknown>({
      method: "auth.staff_resend_otp",
      body: { challenge_id: challenge },
    });
    const next = challengeSchema.parse(data);
    const res = apiSuccess({
      resendIn: next.resend_in,
      expiresIn: next.expires_in,
    });
    // A resend returns a new challenge id; the old code stops working.
    setChallenge(res, next, portal);
    return res;
  } catch (error) {
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
