import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import env from "@/env";

/**
 * Staff identity propagation (FND-002, model pending OD-7).
 *
 * The browser only ever holds an HMAC-signed session cookie. The server verifies
 * it and forwards the verified actor to ERPNext as a signed assertion next to the
 * service token, so ERPNext sees the real staff member. Role, clinic or user id
 * supplied by the client (headers, body, query) is never trusted.
 */
export type Actor = { userId: string; role: string };

export const ACTOR_HEADER = "X-Fixobese-Actor";

const b64 = (value: Buffer | string) =>
  Buffer.from(value).toString("base64url");

function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest();
}

export function signActor(actor: Actor, secret: string, nowMs = Date.now()) {
  const payload = b64(
    JSON.stringify({ ...actor, iat: Math.floor(nowMs / 1000) }),
  );
  return `${payload}.${b64(sign(payload, secret))}`;
}

export function verifyActor(
  token: string | undefined,
  secret: string | undefined,
  opts: { maxAgeSeconds: number; nowMs?: number },
): Actor | null {
  if (!token || !secret) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload, secret);
  const given = Buffer.from(signature, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const nowSeconds = Math.floor((opts.nowMs ?? Date.now()) / 1000);
    if (
      typeof data.userId !== "string" ||
      typeof data.role !== "string" ||
      typeof data.iat !== "number" ||
      nowSeconds - data.iat > opts.maxAgeSeconds
    ) {
      return null;
    }
    return { userId: data.userId, role: data.role };
  } catch {
    return null;
  }
}

function readCookie(header: string | null, name: string) {
  for (const part of (header ?? "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return undefined;
}

/** The verified actor for this request, or null when unauthenticated. */
export function getRequestActor(request: Request): Actor | null {
  return verifyActor(
    readCookie(request.headers.get("cookie"), env.SESSION_COOKIE_NAME),
    env.SESSION_SECRET,
    { maxAgeSeconds: env.SESSION_IDLE_TIMEOUT_SECONDS },
  );
}

/** Headers that carry the verified actor to ERPNext. Client-sent headers are not copied. */
export function actorHeaders(actor: Actor): Record<string, string> {
  if (!env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET must be configured.");
  }
  return { [ACTOR_HEADER]: signActor(actor, env.SESSION_SECRET) };
}

/**
 * Resolve the actor for a route handler. Returns null for anonymous requests; the
 * caller must respond 401 rather than calling ERPNext with the service token alone.
 */
export function withUserSession(request: Request) {
  const actor = getRequestActor(request);
  return actor ? { actor, headers: actorHeaders(actor) } : null;
}
