import { z } from "zod";
import { apiSuccess, apiFailure } from "@/lib/api/response";
import { erpV1 } from "@/lib/erp";
import { challengeSchema } from "@/lib/auth/types";
import { setChallenge } from "@/lib/auth/session-cookies";
import { failFromError } from "@/lib/auth/route-helpers";
import { PORTAL_ROLES } from "@/lib/portal-role";

const requestSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .transform((v) => v.toLowerCase()),
  password: z
    .string()
    .min(8)
    .regex(/[A-Za-z]/)
    .regex(/[0-9]/),
  keepSignedIn: z.boolean().default(false),
  portal: z.enum(PORTAL_ROLES),
});

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("invalid_request", 400);
  const { email, password, keepSignedIn, portal } = parsed.data;

  try {
    const { data } = await erpV1<unknown>({
      method: "auth.staff_login",
      body: { email, password },
    });
    const challenge = challengeSchema.parse(data);
    const res = apiSuccess({ status: "verification_required" });
    setChallenge(res, challenge, `${portal}:${keepSignedIn ? 1 : 0}`);
    return res;
  } catch (error) {
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
