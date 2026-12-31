import { afterEach, describe, expect, it, vi } from "vitest";
import { EnvironmentError, parseEnvironment } from "@/lib/env-schema";
import { redact, REDACTED } from "@/lib/security/redact";
import { authCookieOptions } from "@/lib/security/cookies";
import { signActor, verifyActor } from "@/lib/security/actor";
import { UI_LABEL } from "@/constants/uiLabels";
import {
  freezeClock,
  advanceSeconds,
  restoreClock,
} from "@/test/fixtures/clock";
import { http, HttpResponse } from "msw";
import { server } from "@/test/msw/server";

const SECRET = "x".repeat(40);
const prod = {
  NEXT_PUBLIC_ENV: "production",
  ERPNEXT_BASE_URL: "https://erp.fixobese.test/",
  ERPNEXT_API_KEY: "key-value-123",
  ERPNEXT_API_SECRET: "secret-value-456",
  SESSION_SECRET: SECRET,
};

describe("TC-FND-002-01..03 environment parsing", () => {
  it("TC-FND-002-01 parses a full env and trims the trailing slash", () => {
    const env = parseEnvironment(prod);
    expect(env.ERPNEXT_BASE_URL).toBe("https://erp.fixobese.test");
    expect(env.SESSION_IDLE_TIMEOUT_SECONDS).toBe(1800);
  });

  it("TC-FND-002-02 production without ERPNEXT_BASE_URL names the variable and leaks no secret", () => {
    const { ERPNEXT_BASE_URL: _omit, ...rest } = prod;
    void _omit;
    try {
      parseEnvironment(rest);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(EnvironmentError);
      const message = (error as Error).message;
      expect(message).toContain("ERPNEXT_BASE_URL");
      expect(message).not.toContain(prod.ERPNEXT_API_SECRET);
      expect(message).not.toContain(SECRET);
    }
  });

  it("TC-FND-002-02 development tolerates missing ERPNext values", () => {
    expect(() => parseEnvironment({})).not.toThrow();
  });

  it("TC-FND-002-02 a short SESSION_SECRET is rejected outside development", () => {
    expect(() =>
      parseEnvironment({ ...prod, SESSION_SECRET: "short" }),
    ).toThrow(/SESSION_SECRET/);
  });

  it("TC-FND-002-03 rejects an unknown NEXT_PUBLIC_ENV", () => {
    expect(() => parseEnvironment({ NEXT_PUBLIC_ENV: "prod" })).toThrow(
      /NEXT_PUBLIC_ENV/,
    );
  });
});

describe("TC-FND-002-06 actor propagation", () => {
  afterEach(restoreClock);
  const actor = { userId: "STAFF-1", role: "dietitian" };

  it("TC-FND-002-06 verifies a signed actor and rejects tampering / wrong secret", () => {
    const token = signActor(actor, SECRET);
    expect(verifyActor(token, SECRET, { maxAgeSeconds: 1800 })).toEqual(actor);
    const [payload, sig] = token.split(".");
    const forged = Buffer.from(
      JSON.stringify({ userId: "STAFF-1", role: "admin", iat: 1 }),
    ).toString("base64url");
    expect(
      verifyActor(`${forged}.${sig}`, SECRET, { maxAgeSeconds: 1800 }),
    ).toBeNull();
    expect(
      verifyActor(`${payload}.${sig}`, "y".repeat(40), { maxAgeSeconds: 1800 }),
    ).toBeNull();
    expect(verifyActor(undefined, SECRET, { maxAgeSeconds: 1800 })).toBeNull();
  });

  it("TC-FND-002-06 an actor older than the idle timeout is rejected", () => {
    freezeClock();
    const token = signActor(actor, SECRET);
    advanceSeconds(1799);
    expect(verifyActor(token, SECRET, { maxAgeSeconds: 1800 })).toEqual(actor);
    advanceSeconds(2);
    expect(verifyActor(token, SECRET, { maxAgeSeconds: 1800 })).toBeNull();
  });
});

describe("TC-FND-002-06 ERPNext call carries the actor", () => {
  it("TC-FND-002-06 sends the signed actor header, ignores a client x-role, keeps the service token", async () => {
    vi.resetModules();
    vi.stubEnv("ERPNEXT_BASE_URL", "https://erpnext.fixobese.test");
    vi.stubEnv("ERPNEXT_API_KEY", "svc-key-123");
    vi.stubEnv("ERPNEXT_API_SECRET", "svc-secret-456");
    vi.stubEnv("SESSION_SECRET", SECRET);
    vi.stubEnv("NEXT_PUBLIC_ENV", "development");
    let received: Headers | undefined;
    server.use(
      http.all(
        "https://erpnext.fixobese.test/api/method/fixobese.test.me",
        ({ request }) => {
          received = request.headers;
          return HttpResponse.json({ message: { ok: true } });
        },
      ),
    );
    const { withUserSession } = await import("@/lib/security/actor");
    const { erpNextRequest } = await import("@/lib/erpnext/client");
    const token = signActor({ userId: "STAFF-A", role: "dietitian" }, SECRET);
    const request = new Request("http://localhost/api/x", {
      headers: { cookie: `fixobese_session=${token}`, "x-role": "admin" },
    });
    const session = withUserSession(request);
    expect(session?.actor).toEqual({ userId: "STAFF-A", role: "dietitian" });
    await erpNextRequest("/api/method/fixobese.test.me", {
      actor: session!.actor,
    });
    expect(received?.get("x-fixobese-actor")).toBeTruthy();
    expect(received?.get("x-role")).toBeNull();
    expect(received?.get("authorization")).toBe(
      "token svc-key-123:svc-secret-456",
    );
    expect(withUserSession(new Request("http://localhost/api/x"))).toBeNull();
    vi.unstubAllEnvs();
  });
});

describe("TC-FND-002-07 redaction", () => {
  it("TC-FND-002-07 redacts password, otp and authorization recursively", () => {
    const out = redact({
      user: "a",
      password: "Passw0rd1",
      nested: { otp: "123456", cookie: "c", list: [{ apiKey: "k" }] },
      authorization: "token a:b",
    });
    expect(out).toEqual({
      user: "a",
      password: REDACTED,
      nested: { otp: REDACTED, cookie: REDACTED, list: [{ apiKey: REDACTED }] },
      authorization: REDACTED,
    });
  });
});

describe("TC-FND-002-08 cookies", () => {
  it.each(["staging", "uat", "production"] as const)(
    "TC-FND-002-08 %s cookies are secure, httpOnly, sameSite strict",
    (appEnv) => {
      expect(authCookieOptions(appEnv)).toMatchObject({
        secure: true,
        httpOnly: true,
        sameSite: "strict",
      });
    },
  );
  it("TC-FND-002-08 development is not secure", () => {
    expect(authCookieOptions("development").secure).toBe(false);
  });
});

describe("TC-FND-002-LBL", () => {
  it("TC-FND-002-LBL config failures reuse ERR_SERVER", () => {
    expect(UI_LABEL.ERR_SERVER).toBeTruthy();
  });
});

describe("TC-FND-002-05 server-only import restriction", () => {
  it("TC-FND-002-05 ESLint rejects server-only imports from components", async () => {
    const { ESLint } = await import("eslint");
    const eslint = new ESLint();
    const [bad] = await eslint.lintText(
      'import { erpNextRequest } from "@/lib/erpnext/client";\nexport const x = erpNextRequest;\n',
      { filePath: "src/components/bad.tsx" },
    );
    expect(bad.messages.some((m) => m.ruleId === "no-restricted-imports")).toBe(
      true,
    );
    const [ok] = await eslint.lintText(
      'import { cn } from "@/lib/utils";\nexport const x = cn;\n',
      { filePath: "src/components/ok.tsx" },
    );
    expect(ok.messages.some((m) => m.ruleId === "no-restricted-imports")).toBe(
      false,
    );
  }, 120_000);
});
