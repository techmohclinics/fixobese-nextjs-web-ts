// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

const BASE = "https://erp.fixobese.test";
const V1 = `${BASE}/api/method/fixobese.api.v1.`;
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined),
  }),
}));
vi.mock("server-only", () => ({}));

const server = setupServer();
beforeEach(() => {
  server.listen();
  vi.resetModules();
  vi.stubEnv("ERPNEXT_BASE_URL", BASE);
  jar.clear();
});
afterEach(() => {
  server.resetHandlers();
  server.close();
  vi.unstubAllEnvs();
});

const post = (url: string, body: unknown) =>
  new Request(`https://portal.test${url}`, {
    method: "POST",
    body: JSON.stringify(body),
  });
const challenge = {
  challenge_id: "CH1",
  masked_mobile: "+91 98••• ••657",
  expires_in: 600,
  resend_in: 30,
};
const me = (roleId: string) => ({
  user: { id: "a@fixobese.in", email: "a@fixobese.in", full_name: "Riya Shah" },
  roles: [{ id: roleId, label: "x" }],
  clinics: [],
  capabilities: ["patient.view"],
});
const verified = (roleId: string) => ({
  data: {
    access_token: "fxa_1",
    access_expires_in: 899,
    refresh_token: "fxr_1",
    refresh_expires_in: 43199,
    me: me(roleId),
  },
});

describe("TC-FND-007-17 sign-in against the ERP v1 API", () => {
  it("TC-FND-007-17 sets httpOnly challenge cookies and keeps the id out of the body", async () => {
    server.use(
      http.post(`${V1}auth.staff_login`, () =>
        HttpResponse.json({ data: challenge }),
      ),
    );
    const { POST } = await import("@/app/api/auth/sign-in/route");
    const res = await POST(
      post("/api/auth/sign-in", {
        email: "A@Fixobese.in ",
        password: "Passw0rd1",
        portal: "dietitian",
        keepSignedIn: true,
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.text()).not.toContain("CH1");
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/fixobese_auth_challenge=CH1/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=strict/i);
    expect(cookie).toMatch(/dietitian%3A1/);
  });

  it("TC-FND-007-06 maps INVALID_CREDENTIALS with attempts left and ACCOUNT_LOCKED with retry_in", async () => {
    server.use(
      http.post(`${V1}auth.staff_login`, () =>
        HttpResponse.json(
          {
            error: {
              code: "INVALID_CREDENTIALS",
              message: "secret wording",
              details: { attempts_left: 4 },
            },
          },
          { status: 401 },
        ),
      ),
    );
    const { POST } = await import("@/app/api/auth/sign-in/route");
    const res = await POST(
      post("/api/auth/sign-in", {
        email: "a@fixobese.in",
        password: "Passw0rd1",
        portal: "dietitian",
      }),
    );
    const body = await res.json();
    expect(res.status).toBe(401);
    expect(body.error).toEqual({
      code: "invalid_credentials",
      details: { attemptsLeft: 4 },
    });
    server.use(
      http.post(`${V1}auth.staff_login`, () =>
        HttpResponse.json(
          { error: { code: "ACCOUNT_LOCKED", details: { retry_in: 900 } } },
          { status: 429 },
        ),
      ),
    );
    const locked = await POST(
      post("/api/auth/sign-in", {
        email: "a@fixobese.in",
        password: "Passw0rd1",
        portal: "dietitian",
      }),
    );
    expect(locked.status).toBe(429);
    expect((await locked.json()).error.details.retryIn).toBe(900);
  });
});

describe("TC-FND-008 verify", () => {
  it("TC-FND-008-12 refuses without a challenge cookie", async () => {
    const { POST } = await import("@/app/api/auth/verify/route");
    expect(
      (await POST(post("/api/auth/verify", { code: "123456" }))).status,
    ).toBe(401);
  });

  it("TC-FND-008-07 stores tokens only in httpOnly cookies and clears the challenge", async () => {
    jar.set("fixobese_auth_challenge", "CH1");
    jar.set("fixobese_auth_portal", "dietitian:0");
    let sent: unknown;
    server.use(
      http.post(`${V1}auth.staff_verify_otp`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(verified("FX Dietitian"));
      }),
    );
    const { POST } = await import("@/app/api/auth/verify/route");
    const res = await POST(post("/api/auth/verify", { code: "048213" }));
    expect(sent).toEqual({
      challenge_id: "CH1",
      code: "048213",
      keep_signed_in: false,
    });
    const text = await res.text();
    expect(text).not.toMatch(/fxa_1|fxr_1/);
    const cookies = res.headers.getSetCookie().join("\n");
    expect(cookies).toMatch(/fixobese_access=fxa_1.*HttpOnly/i);
    expect(cookies).toMatch(/fixobese_refresh=fxr_1/);
  });

  it("TC-FND-007-10 a role for another portal gets role_forbidden, no tokens, and the session is ended", async () => {
    jar.set("fixobese_auth_challenge", "CH1");
    jar.set("fixobese_auth_portal", "dietitian:0");
    const logout = vi.fn(() => HttpResponse.json({ data: {} }));
    server.use(
      http.post(`${V1}auth.staff_verify_otp`, () =>
        HttpResponse.json(verified("FX Endocrinologist")),
      ),
      http.post(`${V1}auth.logout`, logout),
    );
    const { POST } = await import("@/app/api/auth/verify/route");
    const res = await POST(post("/api/auth/verify", { code: "048213" }));
    expect(res.status).toBe(403);
    expect((await res.json()).error.code).toBe("role_forbidden");
    expect(res.headers.getSetCookie().join("\n")).not.toMatch(
      /fixobese_access=fxa/,
    );
    expect(logout).toHaveBeenCalled();
  });

  it("TC-FND-008-05 returns OTP_INVALID with attempts left", async () => {
    jar.set("fixobese_auth_challenge", "CH1");
    jar.set("fixobese_auth_portal", "dietitian:0");
    server.use(
      http.post(`${V1}auth.staff_verify_otp`, () =>
        HttpResponse.json(
          { error: { code: "OTP_INVALID", details: { attempts_left: 3 } } },
          { status: 400 },
        ),
      ),
    );
    const { POST } = await import("@/app/api/auth/verify/route");
    const res = await POST(post("/api/auth/verify", { code: "000000" }));
    expect((await res.json()).error).toEqual({
      code: "otp_invalid",
      details: { attemptsLeft: 3 },
    });
  });
});

describe("TC-FND-011 no Authorization on sign-in calls and session refresh", () => {
  it("TC-FND-011-01 never sends a bearer token to refresh and replaces both tokens", async () => {
    jar.set("fixobese_access", "fxa_old");
    jar.set("fixobese_refresh", "fxr_old");
    let refreshAuth: string | null = "unset";
    server.use(
      http.get(`${V1}portal.me.get`, ({ request }) =>
        request.headers.get("authorization") === "Bearer fxa_new"
          ? HttpResponse.json({ data: me("FX Dietitian") })
          : HttpResponse.json(
              { error: { code: "UNAUTHENTICATED" } },
              { status: 401 },
            ),
      ),
      http.post(`${V1}auth.refresh`, ({ request }) => {
        refreshAuth = request.headers.get("authorization");
        return HttpResponse.json({
          data: {
            access_token: "fxa_new",
            access_expires_in: 899,
            refresh_token: "fxr_new",
            refresh_expires_in: 43199,
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/auth/session/route");
    const res = await GET();
    expect(res.status).toBe(200);
    expect(refreshAuth).toBeNull();
    expect(res.headers.getSetCookie().join("\n")).toMatch(
      /fixobese_refresh=fxr_new/,
    );
    expect((await res.json()).data.portals).toEqual(["dietitian"]);
  });

  it("TC-FND-011-08 a dead refresh clears the cookies and answers once with a stable code", async () => {
    jar.set("fixobese_refresh", "fxr_old");
    server.use(
      http.post(`${V1}auth.refresh`, () =>
        HttpResponse.json({ error: { code: "SESSION_IDLE" } }, { status: 401 }),
      ),
    );
    const { GET } = await import("@/app/api/auth/session/route");
    const res = await GET();
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("session_idle");
    expect(res.headers.getSetCookie().join("\n")).toMatch(/fixobese_refresh=;/);
  });
});

describe("TC-FND-007-20 optional 2-step code (code_required)", () => {
  it("TC-FND-007-20 signs in straight away when staff_login says code_required false", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(`${V1}auth.staff_login`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          data: { ...verified("FX Dietitian").data, code_required: false },
        });
      }),
    );
    const { POST } = await import("@/app/api/auth/sign-in/route");
    const res = await POST(
      post("/api/auth/sign-in", {
        email: "a@fixobese.in",
        password: "Passw0rd1",
        portal: "dietitian",
        keepSignedIn: true,
      }),
    );
    expect(res.status).toBe(200);
    expect(sent.keep_signed_in).toBe(true);
    const body = await res.text();
    expect(body).toContain("signed_in");
    expect(body).not.toContain("fxa_1");
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/fixobese_access=fxa_1/);
    expect(cookie).toMatch(/HttpOnly/i);
  });

  it("TC-FND-011-26 keep-signed-in gives a persistent refresh cookie; unticked gives a session cookie that ends with the browser", async () => {
    server.use(
      http.post(`${V1}auth.staff_login`, () =>
        HttpResponse.json({
          data: { ...verified("FX Dietitian").data, code_required: false },
        }),
      ),
    );
    const { POST } = await import("@/app/api/auth/sign-in/route");
    const signIn = async (keepSignedIn: boolean) => {
      const res = await POST(
        post("/api/auth/sign-in", {
          email: `k${keepSignedIn ? 1 : 0}@fixobese.in`,
          password: "Passw0rd1",
          portal: "dietitian",
          keepSignedIn,
        }),
      );
      return res.headers.getSetCookie();
    };
    const kept = await signIn(true);
    const keptRefresh = kept.find((c) => c.startsWith("fixobese_refresh="));
    expect(keptRefresh).toMatch(/Max-Age=43199/i);
    const plain = await signIn(false);
    const plainRefresh = plain.find((c) => c.startsWith("fixobese_refresh="));
    expect(plainRefresh).not.toMatch(/Max-Age|Expires/i);
    // The short access cookie follows the access token either way.
    expect(plain.find((c) => c.startsWith("fixobese_access="))).toMatch(
      /Max-Age=899/i,
    );
  });

  it("TC-FND-007-21 ends the session and keeps nothing when the no-code sign-in is for another portal", async () => {
    let loggedOut = false;
    server.use(
      http.post(`${V1}auth.staff_login`, () =>
        HttpResponse.json({
          data: { ...verified("FX Dietitian").data, code_required: false },
        }),
      ),
      http.post(`${V1}auth.logout`, () => {
        loggedOut = true;
        return HttpResponse.json({ data: {} });
      }),
    );
    const { POST } = await import("@/app/api/auth/sign-in/route");
    const res = await POST(
      post("/api/auth/sign-in", {
        email: "a@fixobese.in",
        password: "Passw0rd1",
        portal: "personal_trainer",
      }),
    );
    expect(res.status).toBe(403);
    expect(loggedOut).toBe(true);
    expect(res.headers.get("set-cookie") ?? "").not.toMatch(
      /fixobese_access=fxa/,
    );
  });

  it("TC-FND-009-21 a reset link is checked on open without a password, and an invalid one is the same expired answer", async () => {
    let sent: unknown;
    server.use(
      http.post(`${V1}auth.reset_inspect`, async ({ request }) => {
        sent = await request.json();
        return sent && (sent as { token: string }).token === "GOOD"
          ? HttpResponse.json({ data: { valid: true, expires_in: 1500 } })
          : HttpResponse.json(
              { error: { code: "RESET_LINK_INVALID", message: "x" } },
              { status: 410 },
            );
      }),
    );
    const { POST } = await import("@/app/api/auth/reset-password/route");
    const ok = await POST(post("/api/auth/reset-password", { token: "GOOD" }));
    expect(ok.status).toBe(200);
    expect(sent).toEqual({ token: "GOOD" });
    const bad = await POST(post("/api/auth/reset-password", { token: "OLD" }));
    expect(bad.status).toBe(410);
    expect((await bad.json()).error.code).toBe("reset_link_invalid");
    expect((await POST(post("/api/auth/reset-password", {}))).status).toBe(422);
  });

  it("TC-FND-009-20 an invite is inspected before activation and signs in when the code is off", async () => {
    const order: string[] = [];
    server.use(
      http.post(`${V1}auth.invite_inspect`, () => {
        order.push("inspect");
        return HttpResponse.json({
          data: {
            full_name: "Riya Shah",
            email: "a@fixobese.in",
            roles: ["FX Dietitian"],
          },
        });
      }),
      http.post(`${V1}auth.invite_activate`, () => {
        order.push("activate");
        return HttpResponse.json({
          data: { ...verified("FX Dietitian").data, code_required: false },
        });
      }),
    );
    const { POST } = await import("@/app/api/auth/invite/route");
    const res = await POST(
      post("/api/auth/invite", { token: "T", password: "Passw0rd1" }),
    );
    expect(res.status).toBe(200);
    expect(order).toEqual(["inspect", "activate"]);
    expect(await res.text()).toContain("signed_in");
  });

  it("TC-FND-011-20 refresh keeps the tokens on a 5xx or rate limit and clears them on REFRESH_INVALID", async () => {
    jar.set("fixobese_refresh", "fxr_1");
    server.use(
      http.post(`${V1}auth.refresh`, () =>
        HttpResponse.json(
          { error: { code: "SERVICE_UNAVAILABLE", message: "x" } },
          { status: 503 },
        ),
      ),
    );
    const { GET } = await import("@/app/api/auth/refresh/route");
    const url = "https://portal.test/api/auth/refresh?next=/dietitian";
    const kept = await GET(new Request(url));
    expect(kept.headers.get("set-cookie") ?? "").not.toMatch(
      /fixobese_refresh=;|Max-Age=0/i,
    );
    server.use(
      http.post(`${V1}auth.refresh`, () =>
        HttpResponse.json(
          { error: { code: "REFRESH_INVALID", message: "x" } },
          { status: 401 },
        ),
      ),
    );
    const cleared = await GET(new Request(url));
    expect(cleared.headers.get("set-cookie") ?? "").toMatch(
      /fixobese_refresh=;/,
    );
  });
});

describe("TC-FND-007-25 2-step settings route", () => {
  it("TC-FND-007-25 starts, enables with the cookie challenge and disables with the password", async () => {
    jar.set("fixobese_access", "fxa_1");
    const seen: Record<string, unknown> = {};
    server.use(
      http.post(`${V1}portal.security.two_step_start`, () =>
        HttpResponse.json({ data: challenge }),
      ),
      http.post(`${V1}portal.security.two_step_enable`, async ({ request }) => {
        seen.enable = await request.json();
        return HttpResponse.json({ data: { two_step: true } });
      }),
      http.post(
        `${V1}portal.security.two_step_disable`,
        async ({ request }) => {
          seen.disable = await request.json();
          return HttpResponse.json({ data: { two_step: false } });
        },
      ),
    );
    const { POST } = await import("@/app/api/auth/two-step/route");
    const start = await POST(post("/api/auth/two-step", { action: "start" }));
    expect(await start.text()).not.toContain("CH1");
    expect(start.headers.get("set-cookie")).toMatch(
      /fixobese_2step_challenge=CH1/,
    );
    jar.set("fixobese_2step_challenge", "CH1");
    const enable = await POST(
      post("/api/auth/two-step", { action: "enable", code: "048213" }),
    );
    expect(enable.status).toBe(200);
    expect(seen.enable).toEqual({ challenge_id: "CH1", code: "048213" });
    const off = await POST(
      post("/api/auth/two-step", { action: "disable", password: "Passw0rd1" }),
    );
    expect(await off.json()).toMatchObject({ data: { twoStep: false } });
    expect(seen.disable).toEqual({ password: "Passw0rd1" });
  });

  it("TC-FND-007-26 refreshes once on UNAUTHENTICATED and repeats the call", async () => {
    jar.set("fixobese_access", "old");
    jar.set("fixobese_refresh", "fxr_1");
    let attempts = 0;
    server.use(
      http.post(`${V1}portal.security.two_step_start`, ({ request }) => {
        attempts += 1;
        return request.headers.get("authorization") === "Bearer fxa_new"
          ? HttpResponse.json({ data: challenge })
          : HttpResponse.json(
              { error: { code: "UNAUTHENTICATED", message: "x" } },
              { status: 401 },
            );
      }),
      http.post(`${V1}auth.refresh`, () =>
        HttpResponse.json({
          data: {
            access_token: "fxa_new",
            access_expires_in: 899,
            refresh_token: "fxr_new",
            refresh_expires_in: 43199,
          },
        }),
      ),
    );
    const { POST } = await import("@/app/api/auth/two-step/route");
    const res = await POST(post("/api/auth/two-step", { action: "start" }));
    expect(res.status).toBe(200);
    expect(attempts).toBe(2);
    expect(res.headers.get("set-cookie")).toMatch(/fixobese_access=fxa_new/);
  });
});

describe("FND foundation hardening", () => {
  it("TC-FND-007-14 the sixth sign-in a minute for one email is 429 rate_limited with Retry-After, before the ERP is called", async () => {
    let erpCalls = 0;
    server.use(
      http.post(`${V1}auth.staff_login`, () => {
        erpCalls += 1;
        return HttpResponse.json({ data: challenge });
      }),
    );
    const { POST } = await import("@/app/api/auth/sign-in/route");
    const send = (email: string) =>
      POST(post("/api/auth/sign-in", { email, password: "Passw0rd1" }));
    for (let i = 0; i < 5; i += 1)
      expect((await send("limit@fixobese.in")).status).toBe(200);
    const sixth = await send("limit@fixobese.in");
    expect(sixth.status).toBe(429);
    expect((await sixth.json()).error.code).toBe("rate_limited");
    expect(Number(sixth.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(erpCalls).toBe(5);
    expect((await send("other@fixobese.in")).status).toBe(200);
  });

  it("TC-FND-007-15 a limited sign-in leaves no email in the counter key", async () => {
    const { hashKey } = await import("@/lib/security/rate-limit");
    expect(hashKey("a@fixobese.in")).not.toContain("fixobese");
  });

  it("TC-FND-011-20 sign-out with an expired access token refreshes once and still closes the ERP session", async () => {
    jar.set("fixobese_access", "fxa_old");
    jar.set("fixobese_refresh", "fxr_1");
    let closedWith = "";
    server.use(
      http.post(`${V1}auth.logout`, ({ request }) => {
        const token = request.headers.get("authorization");
        if (token === "Bearer fxa_old")
          return HttpResponse.json(
            { error: { code: "UNAUTHENTICATED", message: "x" } },
            { status: 401 },
          );
        closedWith = token ?? "";
        return HttpResponse.json({ data: {} });
      }),
      http.post(`${V1}auth.refresh`, () =>
        HttpResponse.json({
          data: {
            access_token: "fxa_new",
            access_expires_in: 899,
            refresh_token: "fxr_2",
            refresh_expires_in: 43199,
          },
        }),
      ),
    );
    const { POST } = await import("@/app/api/auth/logout/route");
    const res = await POST();
    expect(res.status).toBe(200);
    expect(closedWith).toBe("Bearer fxa_new");
    expect(res.headers.getSetCookie().join("\n")).toMatch(/fixobese_access=;/);
  });

  it("TC-FND-011-21 a refused refresh token is a 401 refresh_invalid that does not clear the cookies another tab may have just set", async () => {
    jar.set("fixobese_refresh", "fxr_stale");
    server.use(
      http.post(`${V1}auth.refresh`, () =>
        HttpResponse.json(
          { error: { code: "REFRESH_INVALID", message: "x" } },
          { status: 401 },
        ),
      ),
      http.post(`${V1}portal.patient.clinics`, () =>
        HttpResponse.json({ data: {} }),
      ),
    );
    const { staffCall } = await import("@/lib/auth/staff-call");
    const thrown = await staffCall("portal.patient.clinics", {}).catch(
      (error: Response) => error,
    );
    const res = thrown as Response;
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("refresh_invalid");
    expect(res.headers.getSetCookie().join("\n")).not.toMatch(
      /fixobese_refresh=;/,
    );
  });

  it("TC-FND-011-22 other ended-session codes still clear the cookies", async () => {
    jar.set("fixobese_refresh", "fxr_1");
    server.use(
      http.post(`${V1}auth.refresh`, () =>
        HttpResponse.json(
          { error: { code: "SESSION_EXPIRED", message: "x" } },
          { status: 401 },
        ),
      ),
    );
    const { staffCall } = await import("@/lib/auth/staff-call");
    const res = (await staffCall("portal.patient.clinics", {}).catch(
      (error: Response) => error,
    )) as Response;
    expect(res.status).toBe(401);
    expect(res.headers.getSetCookie().join("\n")).toMatch(/fixobese_refresh=;/);
  });
});
