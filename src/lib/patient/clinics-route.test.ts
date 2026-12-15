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
  jar.set("fixobese_access", "fxa_1");
  jar.set("fixobese_refresh", "fxr_1");
});
afterEach(() => {
  server.resetHandlers();
  server.close();
  vi.unstubAllEnvs();
});

describe("ADM-011 clinics route", () => {
  it("TC-ADM-011-11 returns the clinics the server allows, with the not-live flag, uncached", async () => {
    server.use(
      http.get(`${V1}portal.patient.clinics`, () =>
        HttpResponse.json({
          data: {
            clinics: [
              { id: "SUR", name: "Surat", code: "SUR", is_live: true },
              { id: "AMD", name: "Ahmedabad", code: null, is_live: false },
            ],
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/patients/clinics/route");
    const res = (await GET()) as Response;
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect((await res.json()).data.clinics).toEqual([
      { id: "SUR", name: "Surat", isLive: true },
      { id: "AMD", name: "Ahmedabad", isLive: false },
    ]);
  });

  it("TC-ADM-011-12 a refusal from the server is passed on, an odd answer is 503", async () => {
    server.use(
      http.get(`${V1}portal.patient.clinics`, () =>
        HttpResponse.json(
          { error: { code: "FORBIDDEN", message: "No" } },
          { status: 403 },
        ),
      ),
    );
    const { GET } = await import("@/app/api/patients/clinics/route");
    expect(((await GET()) as Response).status).toBe(403);
    server.use(
      http.get(`${V1}portal.patient.clinics`, () =>
        HttpResponse.json({ data: { nope: 1 } }),
      ),
    );
    expect(((await GET()) as Response).status).toBe(503);
  });
});
