import "server-only";

import { parseEnvironment } from "@/lib/env-schema";

/**
 * Validated server environment. Fails fast at startup with a message that names
 * the offending variables but never prints a value. Outside development the
 * ERPNext credentials and SESSION_SECRET (>= 32 chars) are required.
 */
const env = parseEnvironment({
  ERPNEXT_BASE_URL: process.env.ERPNEXT_BASE_URL,
  ERPNEXT_API_KEY: process.env.ERPNEXT_API_KEY,
  ERPNEXT_API_SECRET: process.env.ERPNEXT_API_SECRET,
  ERPNEXT_AUTH_SIGN_IN_METHOD: process.env.ERPNEXT_AUTH_SIGN_IN_METHOD,
  SESSION_COOKIE_NAME: process.env.SESSION_COOKIE_NAME,
  SESSION_SECRET: process.env.SESSION_SECRET,
  SESSION_IDLE_TIMEOUT_SECONDS: process.env.SESSION_IDLE_TIMEOUT_SECONDS,
  TRUSTED_MEETING_HOSTS: process.env.TRUSTED_MEETING_HOSTS,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_ENV: process.env.NEXT_PUBLIC_ENV,
  NEXT_PUBLIC_PORTAL_ROLE: process.env.NEXT_PUBLIC_PORTAL_ROLE,
  NEXT_PUBLIC_UI_LABEL_URL_EN: process.env.NEXT_PUBLIC_UI_LABEL_URL_EN,
});

export default env;
