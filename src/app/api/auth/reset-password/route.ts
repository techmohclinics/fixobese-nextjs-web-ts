import { z } from "zod";
import { apiSuccess, apiFailure } from "@/lib/api/response";
import { erpV1 } from "@/lib/erp";
import { failFromError } from "@/lib/auth/route-helpers";

const schema = z.object({
  token: z.string().min(1),
  password: z
    .string()
    .min(8)
    .max(512)
    .regex(/[A-Za-z]/)
    .regex(/[0-9]/),
});

const inspect = z.object({ token: z.string().min(1) });

/**
 * POST /api/auth/reset-password  { token } checks the link on open (`auth.reset_inspect`: it
 * answers valid or RESET_LINK_INVALID, with no name or email, and does not use the link up);
 * add `password` to reset (`auth.reset_password`).
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (body && typeof body === "object" && !("password" in body)) {
    const checked = inspect.safeParse(body);
    if (!checked.success) return apiFailure("validation_error", 422);
    try {
      await erpV1({ method: "auth.reset_inspect", body: checked.data });
      return apiSuccess({ valid: true });
    } catch (error) {
      return failFromError(error);
    }
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    await erpV1({ method: "auth.reset_password", body: parsed.data });
    return apiSuccess({ reset: true });
  } catch (error) {
    return failFromError(error);
  }
}
