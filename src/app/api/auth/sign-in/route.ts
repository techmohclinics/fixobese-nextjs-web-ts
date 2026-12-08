import { NextResponse } from "next/server";
import { z } from "zod";
import env from "@/env";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { erpNextRequest } from "@/lib/api/server";

const signInRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(8)
    .regex(/[A-Za-z]/)
    .regex(/[0-9]/),
  keepSignedIn: z.boolean().default(false),
});

const signInResultSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("verification_required"),
    challengeId: z.string().min(1),
  }),
  z.object({
    status: z.literal("invalid_credentials"),
    attemptsLeft: z.number().int().min(0).max(4),
  }),
  z.object({ status: z.literal("locked") }),
  z.object({ status: z.literal("deactivated") }),
  z.object({ status: z.literal("role_forbidden") }),
]);

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsedRequest = signInRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return apiFailure("invalid_request", 400);
  }

  try {
    const { data: response } = await erpNextRequest<unknown>(
      `/api/method/${env.ERPNEXT_AUTH_SIGN_IN_METHOD.replace(/^\/+/, "")}`,
      { method: "POST", body: parsedRequest.data },
    );
    const result = signInResultSchema.safeParse(response);
    if (!result.success) {
      return apiFailure("unavailable", 502);
    }

    if (result.data.status === "verification_required") {
      const nextResponse = apiSuccess({ status: result.data.status });
      nextResponse.cookies.set(
        "fixobese_auth_challenge",
        result.data.challengeId,
        {
          httpOnly: true,
          sameSite: "strict",
          secure: env.NEXT_PUBLIC_ENV === "production",
          path: "/",
        },
      );
      return nextResponse;
    }

    if (result.data.status === "invalid_credentials") {
      return apiFailure("invalid_credentials", 401, {
        details: { attemptsLeft: result.data.attemptsLeft },
      });
    }

    return apiFailure(
      result.data.status,
      result.data.status === "locked" ? 423 : 403,
    );
  } catch {
    return apiFailure("unavailable", 503);
  }
}
