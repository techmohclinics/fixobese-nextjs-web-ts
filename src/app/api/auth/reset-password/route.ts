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

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiFailure("validation_error", 422);
  try {
    await erpV1({ method: "auth.reset_password", body: parsed.data });
    return apiSuccess({ reset: true });
  } catch (error) {
    return failFromError(error);
  }
}
