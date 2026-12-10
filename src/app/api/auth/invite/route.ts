import { z } from "zod";
import { apiSuccess, apiFailure } from "@/lib/api/response";
import { erpV1 } from "@/lib/erp";
import { challengeSchema, inviteSchema } from "@/lib/auth/types";
import { portalRolesOf } from "@/lib/auth/roles";
import { completeSignIn } from "@/lib/auth/complete-sign-in";
import { setChallenge } from "@/lib/auth/session-cookies";
import { failFromError } from "@/lib/auth/route-helpers";

const inspect = z.object({ token: z.string().min(1) });
const activate = inspect.extend({
  password: z
    .string()
    .min(8)
    .max(128)
    .regex(/[A-Za-z]/)
    .regex(/[0-9]/),
});

/** POST /api/auth/invite  { token } looks the invite up; add `password` to activate it. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    if (body && typeof body === "object" && "password" in body) {
      const parsed = activate.safeParse(body);
      if (!parsed.success) return apiFailure("validation_error", 422);
      // Look the invite up first: the link is used up once it is activated.
      const portal = await portalFromInvite(parsed.data.token);
      if (!portal) return apiFailure("invite_expired", 410);
      const { data } = await erpV1<unknown>({
        method: "auth.invite_activate",
        body: { ...parsed.data, keep_signed_in: false },
      });
      // New staff have the code off, so this usually signs them in straight away.
      if ((data as { code_required?: boolean }).code_required === false)
        return await completeSignIn(data, portal, false);
      const res = apiSuccess({ status: "verification_required" });
      setChallenge(res, challengeSchema.parse(data), `${portal}:0`);
      return res;
    }
    const parsed = inspect.safeParse(body);
    if (!parsed.success) return apiFailure("validation_error", 422);
    const { data } = await erpV1<unknown>({
      method: "auth.invite_inspect",
      body: parsed.data,
    });
    const invite = inviteSchema.parse(data);
    const portals = portalRolesOf(invite.roles);
    // A role this portal doesn't serve gets the same answer as a bad link (no role leak).
    if (portals.length === 0) return apiFailure("invite_expired", 410);
    return apiSuccess({
      fullName: invite.full_name,
      email: invite.email,
      roles: portals,
    });
  } catch (error) {
    if (error instanceof z.ZodError) return apiFailure("unavailable", 503);
    return failFromError(error);
  }
}

async function portalFromInvite(token: string) {
  const { data } = await erpV1<unknown>({
    method: "auth.invite_inspect",
    body: { token },
  }).catch(() => ({ data: null }));
  const parsed = inviteSchema.safeParse(data);
  return parsed.success ? portalRolesOf(parsed.data.roles)[0] : undefined;
}
