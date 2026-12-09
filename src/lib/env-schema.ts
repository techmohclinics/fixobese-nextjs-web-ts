import { z } from "zod";

/** Pure (no server-only) so it can be unit tested. `src/env.ts` is the only consumer. */

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalUrl = z.preprocess(emptyToUndefined, z.string().url().optional());
const optionalString = z.preprocess(emptyToUndefined, z.string().optional());

export const APP_ENVIRONMENTS = [
  "development",
  "staging",
  "uat",
  "production",
] as const;

const environmentSchema = z.object({
  ERPNEXT_BASE_URL: optionalUrl,
  ERPNEXT_API_KEY: optionalString,
  ERPNEXT_API_SECRET: optionalString,
  ERPNEXT_AUTH_SIGN_IN_METHOD: z.string().default("fixobese.api.auth.sign_in"),
  SESSION_COOKIE_NAME: z.string().min(1).default("fixobese_session"),
  SESSION_SECRET: optionalString,
  SESSION_IDLE_TIMEOUT_SECONDS: z.coerce
    .number()
    .int()
    .min(60)
    .max(86_400)
    .default(1800),
  /** Dev/test only: in-memory identity fixtures instead of ERPNext (FND-018). */
  IDENTITY_STUB: z.preprocess(
    (value) =>
      typeof value === "string"
        ? ["1", "true"].includes(value.trim().toLowerCase())
        : value,
    z.boolean().default(false),
  ),
  TRUSTED_MEETING_HOSTS: z.string().default(""),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_ENV: z.enum(APP_ENVIRONMENTS).default("development"),
  NEXT_PUBLIC_UI_LABEL_URL_EN: optionalUrl,
});

/** Required outside development. Names only; values are never echoed. */
const REQUIRED_OUTSIDE_DEVELOPMENT = [
  "ERPNEXT_BASE_URL",
  "ERPNEXT_API_KEY",
  "ERPNEXT_API_SECRET",
  "SESSION_SECRET",
] as const;

const MIN_SESSION_SECRET_LENGTH = 32;

export class EnvironmentError extends Error {
  constructor(public readonly variables: string[]) {
    super(
      `Invalid environment configuration. Check these variables: ${variables.join(", ")}`,
    );
    this.name = "EnvironmentError";
  }
}

export type ParsedEnvironment = ReturnType<typeof parseEnvironment>;

/** Parse raw variables; throws an `EnvironmentError` that names variables, never values. */
export function parseEnvironment(raw: Record<string, string | undefined>) {
  const parsed = environmentSchema.safeParse(raw);
  const bad = new Set<string>();

  if (!parsed.success) {
    for (const issue of parsed.error.issues) bad.add(String(issue.path[0]));
  }
  const values = parsed.success ? parsed.data : undefined;

  if (values && values.NEXT_PUBLIC_ENV !== "development") {
    for (const name of REQUIRED_OUTSIDE_DEVELOPMENT) {
      if (!values[name]) bad.add(name);
    }
    if (
      values.SESSION_SECRET &&
      values.SESSION_SECRET.length < MIN_SESSION_SECRET_LENGTH
    ) {
      bad.add("SESSION_SECRET");
    }
  }

  // The identity stub accepts a fixed OTP; it must never run in production.
  if (values?.IDENTITY_STUB && values.NEXT_PUBLIC_ENV === "production") {
    bad.add("IDENTITY_STUB");
  }

  if (bad.size > 0 || !values) throw new EnvironmentError([...bad].sort());

  return {
    ERPNEXT_BASE_URL: values.ERPNEXT_BASE_URL?.replace(/\/+$/, ""),
    ERPNEXT_API_KEY: values.ERPNEXT_API_KEY,
    ERPNEXT_API_SECRET: values.ERPNEXT_API_SECRET,
    ERPNEXT_AUTH_SIGN_IN_METHOD: values.ERPNEXT_AUTH_SIGN_IN_METHOD,
    SESSION_COOKIE_NAME: values.SESSION_COOKIE_NAME,
    SESSION_SECRET: values.SESSION_SECRET,
    SESSION_IDLE_TIMEOUT_SECONDS: values.SESSION_IDLE_TIMEOUT_SECONDS,
    IDENTITY_STUB: values.IDENTITY_STUB,
    TRUSTED_MEETING_HOSTS: values.TRUSTED_MEETING_HOSTS.split(",")
      .map((host) => host.trim().toLowerCase())
      .filter(Boolean),
    NEXT_PUBLIC_APP_URL: values.NEXT_PUBLIC_APP_URL.replace(/\/+$/, ""),
    NEXT_PUBLIC_ENV: values.NEXT_PUBLIC_ENV,
    NEXT_PUBLIC_UI_LABEL_URL_EN: values.NEXT_PUBLIC_UI_LABEL_URL_EN,
  } as const;
}
