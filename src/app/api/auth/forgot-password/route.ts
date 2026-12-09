import { z } from "zod";
import { apiSuccess, apiFailure } from "@/lib/api/response";
import { erpV1 } from "@/lib/erp";
import { failFromError } from "@/lib/auth/route-helpers";

const schema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .transform((v) => v.toLowerCase()),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    await erpV1({
      method: "auth.forgot_password",
      body: { email: parsed.data.email },
    });
    return apiSuccess({ requested: true });
  } catch (error) {
    return failFromError(error);
  }
}
