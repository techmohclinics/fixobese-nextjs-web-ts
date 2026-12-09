import "server-only";

import { z } from "zod";
import { PORTAL_ROLES } from "@/lib/portal-role";

const optionalUrl = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().url().optional(),
);

const environmentSchema = z.object({
  ERPNEXT_BASE_URL: optionalUrl,
  ERPNEXT_API_KEY: z.string().optional(),
  ERPNEXT_API_SECRET: z.string().optional(),
  ERPNEXT_AUTH_SIGN_IN_METHOD: z.string().default("fixobese.api.auth.sign_in"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_ENV: z
    .enum(["development", "staging", "uat", "production"])
    .default("development"),
  NEXT_PUBLIC_UI_LABEL_URL_EN: optionalUrl,
  NEXT_PUBLIC_PORTAL_ROLE: z.enum(PORTAL_ROLES).default("endocrinologist"),
});

const parsedEnvironment = environmentSchema.safeParse({
  ERPNEXT_BASE_URL: process.env.ERPNEXT_BASE_URL,
  ERPNEXT_API_KEY: process.env.ERPNEXT_API_KEY,
  ERPNEXT_API_SECRET: process.env.ERPNEXT_API_SECRET,
  ERPNEXT_AUTH_SIGN_IN_METHOD:
    process.env.ERPNEXT_AUTH_SIGN_IN_METHOD || undefined,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || undefined,
  NEXT_PUBLIC_ENV: process.env.NEXT_PUBLIC_ENV || undefined,
  NEXT_PUBLIC_UI_LABEL_URL_EN: process.env.NEXT_PUBLIC_UI_LABEL_URL_EN,
  NEXT_PUBLIC_PORTAL_ROLE: process.env.NEXT_PUBLIC_PORTAL_ROLE || undefined,
});

if (!parsedEnvironment.success) {
  throw new Error(
    `Invalid environment configuration: ${z.prettifyError(parsedEnvironment.error)}`,
  );
}

const values = parsedEnvironment.data;

const env = {
  ERPNEXT_BASE_URL: values.ERPNEXT_BASE_URL?.replace(/\/+$/, ""),
  ERPNEXT_API_KEY: values.ERPNEXT_API_KEY,
  ERPNEXT_API_SECRET: values.ERPNEXT_API_SECRET,
  ERPNEXT_AUTH_SIGN_IN_METHOD: values.ERPNEXT_AUTH_SIGN_IN_METHOD,
  NEXT_PUBLIC_APP_URL: values.NEXT_PUBLIC_APP_URL.replace(/\/+$/, ""),
  NEXT_PUBLIC_ENV: values.NEXT_PUBLIC_ENV,
  NEXT_PUBLIC_UI_LABEL_URL_EN: values.NEXT_PUBLIC_UI_LABEL_URL_EN,
  NEXT_PUBLIC_PORTAL_ROLE: values.NEXT_PUBLIC_PORTAL_ROLE,
} as const;

export default env;
