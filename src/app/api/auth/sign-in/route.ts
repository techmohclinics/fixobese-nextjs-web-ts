import { z } from "zod";
import { apiSuccess, apiFailure } from "@/lib/api/response";
import { erpV1 } from "@/lib/erp";
import { challengeSchema } from "@/lib/auth/types";
import { setChallenge } from "@/lib/auth/session-cookies";
import { completeSignIn } from "@/lib/auth/complete-sign-in";
import { failFromError } from "@/lib/auth/route-helpers";
import { clientIp, hashKey, hit } from "@/lib/security/rate-limit";
import { PORTAL_ROLES } from "@/lib/portal-role";

const requestSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .transform((v) => v.toLowerCase()),
  // The server decides what a valid password is; only bound the size here.
  password: z.string().min(1).max(512),
  keepSignedIn: z.boolean().default(false),
  portal: z.enum(PORTAL_ROLES).optional(),
});

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return apiFailure("invalid_request", 400);
  const { email, password, keepSignedIn, portal } = parsed.data;

  // Before the ERP is called: 5 a minute for one email, 10 a minute for one address.
  const ip = clientIp(request);
  const byEmail = hit(`sign-in:email:${hashKey(email)}`, 5);
  const byIp = ip ? hit(`sign-in:ip:${hashKey(ip)}`, 10) : null;
  if (!byEmail.allowed || (byIp && !byIp.allowed)) {
    const res = apiFailure("rate_limited", 429);
    res.headers.set(
      "Retry-After",
      String(Math.max(byEmail.retryAfterSeconds, byIp?.retryAfterSeconds ?? 0)),
    );
    return res;
  }

  try {
    const { data } = await erpV1<unknown>({
      method: "auth.staff_login",
      body: { email, password, keep_signed_in: keepSignedIn },
    });
    // The 2-step code is optional (off by default): read `code_required` first.
    if ((data as { code_required?: boolean }).code_required === false)
      return await completeSignIn(data, portal, keepSignedIn);
    const challenge = challengeSchema.parse(data);
    const res = apiSuccess({ status: "verification_required" });
    setChallenge(res, challenge, `${portal ?? "auto"}:${keepSignedIn ? 1 : 0}`);
    return res;
  } catch (error) {
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}
