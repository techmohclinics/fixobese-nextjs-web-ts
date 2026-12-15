// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse, type JsonBodyType } from "msw";
import { setupServer } from "msw/node";
import { NextRequest } from "next/server";

const BASE = "https://erp.fixobese.test";
const V1 = `${BASE}/api/method/fixobese.api.v1.`;
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined),
  }),
}));
vi.mock("server-only", () => ({}));
vi.mock("react", async (orig) => ({
  ...(await orig<typeof import("react")>()),
  cache: <T,>(fn: T) => fn,
}));
const redirect = vi.fn((to: string) => {
  throw new Error(`REDIRECT:${to}`);
});
vi.mock("next/navigation", () => ({ redirect }));

const server = setupServer();
const me = (roleId: string, capabilities = ["patient.view"]) => ({
  user: { id: "a@fixobese.in", email: "a@fixobese.in", full_name: "Riya" },
  roles: [{ id: roleId, label: "x" }],
  clinics: [],
  capabilities,
});

beforeEach(() => {
  server.listen();
  vi.resetModules();
  vi.stubEnv("ERPNEXT_BASE_URL", BASE);
  redirect.mockClear();
  jar.clear();
});
afterEach(() => {
  server.resetHandlers();
  server.close();
  vi.unstubAllEnvs();
});

const meReturns = (body: JsonBodyType, status = 200) =>
  server.use(
    http.get(`${V1}portal.me.get`, () => HttpResponse.json(body, { status })),
  );

describe("TC-FND-012-01 unauthenticated requests", () => {
  it("TC-FND-012-01 the proxy redirects portal pages to sign-in when there is no token cookie", async () => {
    const { proxy } = await import("@/proxy");
    const res = proxy(new NextRequest("https://portal.test/patients"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://portal.test/");
    const withCookie = proxy(
      new NextRequest("https://portal.test/home", {
        headers: { cookie: "fixobese_access=x" },
      }),
    );
    expect(withCookie.headers.get("x-middleware-next")).toBe("1");
  });

  it("TC-FND-012-01 requireSession sends a signed-out user to sign-in and an API gets 401", async () => {
    const { requireSession } = await import("@/lib/auth/guard");
    await expect(requireSession("dietitian")).rejects.toThrow("REDIRECT:/");
    const { guardApi } = await import("@/lib/auth/api-guard");
    const result = await guardApi({ portal: "dietitian" });
    expect((result as { response: Response }).response.status).toBe(401);
  });

  it("TC-FND-012-01 an expired access token with a refresh token redirects through the refresh route back to the page", async () => {
    jar.set("fixobese_access", "old");
    jar.set("fixobese_refresh", "r");
    meReturns({ error: { code: "UNAUTHENTICATED" } }, 401);
    const { requireSession } = await import("@/lib/auth/guard");
    await expect(requireSession("dietitian")).rejects.toThrow(
      "REDIRECT:/api/auth/refresh?next=%2Fhome",
    );
  });
});

describe("TC-FND-012-02 cross-portal access", () => {
  it("TC-FND-012-02 a Dietitian opening another portal lands on their own home; an API call gets 403", async () => {
    jar.set("fixobese_access", "a");
    meReturns({ data: me("FX Dietitian") });
    const { requireSession } = await import("@/lib/auth/guard");
    await expect(requireSession("endocrinologist")).rejects.toThrow(
      "REDIRECT:/home",
    );
    const { guardApi } = await import("@/lib/auth/api-guard");
    const wrongPortal = await guardApi({ portal: "personal_trainer" });
    expect((wrongPortal as { response: Response }).response.status).toBe(403);
    expect(await requireSession("dietitian")).toMatchObject({
      portal: "dietitian",
    });
  });

  it("TC-FND-012-05 a missing capability is 403 even in the right portal; present passes", async () => {
    jar.set("fixobese_access", "a");
    meReturns({ data: me("FX Dietitian", ["patient.view"]) });
    const { guardApi } = await import("@/lib/auth/api-guard");
    const denied = await guardApi({
      portal: "dietitian",
      capability: "prescription.issue",
    });
    expect((denied as { response: Response }).response.status).toBe(403);
    expect(
      "me" in
        (await guardApi({ portal: "dietitian", capability: "patient.view" })),
    ).toBe(true);
  });

  it("TC-FND-012-06 an account with no portal role, or an unknown role, is refused everywhere", async () => {
    jar.set("fixobese_access", "a");
    meReturns({ data: me("FX Patient") });
    const { requireSession } = await import("@/lib/auth/guard");
    await expect(requireSession("dietitian")).rejects.toThrow(
      "REDIRECT:/?reason=session",
    );
  });
});

describe("TC-FND-012-03 out-of-scope looks like not found", () => {
  it("TC-FND-012-03 OUT_OF_SCOPE and NOT_FOUND give the identical 404 body", async () => {
    const { isScopeDenied, notFoundResponse } =
      await import("@/lib/auth/api-guard");
    expect(isScopeDenied("OUT_OF_SCOPE") && isScopeDenied("NOT_FOUND")).toBe(
      true,
    );
    expect(isScopeDenied("FORBIDDEN")).toBe(false);
    const a = notFoundResponse();
    const b = notFoundResponse();
    expect(a.status).toBe(404);
    expect(await a.text()).toBe(await b.text());
  });
});

describe("TC-FND-012-09 return paths", () => {
  it("TC-FND-012-09 only same-origin in-portal paths are accepted", async () => {
    const { safeReturnPath } = await import("@/lib/auth/guard");
    expect(safeReturnPath("/patients/FXO-1")).toBe("/patients/FXO-1");
    expect(safeReturnPath("/prescribe?patient=FXO-1")).toBe(
      "/prescribe?patient=FXO-1",
    );
    for (const bad of [
      "https://evil.test",
      "//evil.test",
      "/\\evil",
      "/api/auth/logout",
      "/verify",
      "/",
      null,
      "",
    ]) {
      expect(safeReturnPath(bad)).toBeNull();
    }
  });
});

describe("TC-FND-011-08 refresh route", () => {
  it("TC-FND-011-08 refreshes once and returns to the page; a dead session goes to sign-in once with a reason", async () => {
    jar.set("fixobese_refresh", "r1");
    server.use(
      http.post(`${V1}auth.refresh`, () =>
        HttpResponse.json({
          data: {
            access_token: "a2",
            access_expires_in: 899,
            refresh_token: "r2",
            refresh_expires_in: 43199,
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/auth/refresh/route");
    const ok = await GET(
      new Request("https://portal.test/api/auth/refresh?next=/patients"),
    );
    expect(ok.headers.get("location")).toMatch(/\/patients$/);
    expect(ok.headers.getSetCookie().join("\n")).toMatch(/fixobese_refresh=r2/);

    server.use(
      http.post(`${V1}auth.refresh`, () =>
        HttpResponse.json({ error: { code: "SESSION_IDLE" } }, { status: 401 }),
      ),
    );
    const idle = await GET(
      new Request("https://portal.test/api/auth/refresh?next=//evil.test"),
    );
    expect(idle.headers.get("location")).toMatch(/\/\?reason=timeout$/);
    expect(idle.headers.getSetCookie().join("\n")).toMatch(
      /fixobese_refresh=;/,
    );
  });
});
