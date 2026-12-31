import type { APP_ENVIRONMENTS } from "@/lib/env-schema";

type AppEnvironment = (typeof APP_ENVIRONMENTS)[number];

/** Options for every auth/session cookie: `secure` in every non-development environment. */
export function authCookieOptions(
  appEnv: AppEnvironment,
  maxAgeSeconds?: number,
) {
  return {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: appEnv !== "development",
    path: "/",
    ...(maxAgeSeconds === undefined ? {} : { maxAge: maxAgeSeconds }),
  };
}
