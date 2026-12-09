import "server-only";

import { createHash } from "node:crypto";
import env from "@/env";
import { erpNextRequest } from "@/lib/api/server";
import { audit as defaultAudit, type createAudit } from "@/lib/audit/record";
import type { IdentityBackend } from "@/lib/adapters/identity/types";
import {
  createErpNextIdentity,
  IDENTITY_METHODS,
} from "@/lib/adapters/identity/real";
import { createStubIdentity } from "@/lib/adapters/identity/stub";

type Audit = ReturnType<typeof createAudit>;

/** Pseudonymous actor for events before a user is known: never the raw email. */
const anonymousActor = (email: string) =>
  `anonymous:${createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 12)}`;

/**
 * Adds the portal-owned audit events for failed identity outcomes (FND-018 AC-6,
 * owner ASSUMED to be the portal until OD-1 decides): one event per sign-in
 * failure, lock or wrong-role denial. Passwords and codes never reach the log.
 */
export function withIdentityAudit(
  backend: IdentityBackend,
  audit: Audit,
): IdentityBackend {
  return {
    ...backend,
    async signIn(input) {
      const result = await backend.signIn(input);
      const outcome =
        result.status === "invalid_credentials"
          ? "failure"
          : result.status === "locked"
            ? "locked"
            : result.status === "role_forbidden" ||
                result.status === "deactivated"
              ? "denied"
              : null;
      if (outcome) {
        await audit.record({
          actor: anonymousActor(input.email),
          role: "unknown",
          action: `auth.sign_in.${result.status}`,
          recordType: "Session",
          recordId: "sign-in",
          outcome,
        });
      }
      return result;
    },
  };
}

/** The stub is used only when `IDENTITY_STUB` is set (rejected at startup in production). */
export function createIdentity(options: {
  stub: boolean;
  signInMethod?: string;
  audit?: Audit;
}) {
  const backend: IdentityBackend = options.stub
    ? createStubIdentity()
    : createErpNextIdentity(
        async (method, body) =>
          (
            await erpNextRequest<unknown>(
              `/api/method/${method.replace(/^\/+/, "")}`,
              { method: "POST", body },
            )
          ).data,
        {
          ...IDENTITY_METHODS,
          signIn: options.signInMethod ?? IDENTITY_METHODS.signIn,
        },
      );
  return withIdentityAudit(backend, options.audit ?? defaultAudit);
}

export const identity = createIdentity({
  stub: env.IDENTITY_STUB,
  signInMethod: env.ERPNEXT_AUTH_SIGN_IN_METHOD,
});
