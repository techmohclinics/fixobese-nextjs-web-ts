import { NextResponse } from "next/server";
import { z } from "zod";
import env from "@/env";
import { authCookieOptions } from "@/lib/security/cookies";
import { apiFailure, apiSuccess } from "@/lib/api/response";
import { identity } from "@/lib/adapters/identity";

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

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsedRequest = signInRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return apiFailure("invalid_request", 400);
  }

  try {
    const { email, password } = parsedRequest.data;
    const result = await identity.signIn({ email, password });

    if (result.status === "verification_required") {
      const nextResponse = apiSuccess({ status: result.status });
      nextResponse.cookies.set(
        "fixobese_auth_challenge",
        result.challengeId,
        authCookieOptions(env.NEXT_PUBLIC_ENV),
      );
      return nextResponse;
    }

    if (result.status === "invalid_credentials") {
      return apiFailure("invalid_credentials", 401, {
        details: { attemptsLeft: result.attemptsLeft },
      });
    }

    return apiFailure(result.status, result.status === "locked" ? 423 : 403);
  } catch {
    return apiFailure("unavailable", 503);
  }
}
