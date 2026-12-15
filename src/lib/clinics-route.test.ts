// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

const BASE = "https://erp.fixobese.test";
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined),
  }),
}));
vi.mock("server-only", () => ({}));
const guard = vi.fn();
vi.mock("@/lib/auth/api-guard", () => ({
  guardApi: (...a: unknown[]) => guard(...a),
}));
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

describe("ADM-006 clinics route", () => {
  it("TC-ADM-006-08 needs the admin portal and patient.create; a refusal is returned as is and the ERP is not called", async () => {
    let called = false;
    server.use(
      http.get(
        `${BASE}/api/method/fixobese.api.v1.portal.patient.clinics`,
        () => {
          called = true;
          return HttpResponse.json({ data: { clinics: [] } });
        },
      ),
    );
    guard.mockResolvedValue({ response: new Response("no", { status: 403 }) });
    const { GET } = await import("@/app/api/clinics/route");
    expect(((await GET()) as Response).status).toBe(403);
    expect(guard).toHaveBeenCalledWith({
      portal: "admin",
      capability: "patient.create",
    });
    expect(called).toBe(false);
  });

  it("TC-ADM-006-03 maps the ERP clinics to id, name and isLive", async () => {
    guard.mockResolvedValue({ me: {} });
    server.use(
      http.get(
        `${BASE}/api/method/fixobese.api.v1.portal.patient.clinics`,
        () =>
          HttpResponse.json({
            data: {
              clinics: [
                { id: "SUR", code: "SUR", name: "Surat", is_live: true },
                {
                  id: "AMD",
                  code: null,
                  name: "Ahmedabad",
                  is_live: false,
                  extra: 1,
                },
              ],
            },
          }),
      ),
    );
    const { GET } = await import("@/app/api/clinics/route");
    const res = (await GET()) as Response;
    expect((await res.json()).data.clinics).toEqual([
      { id: "SUR", name: "Surat", isLive: true },
      { id: "AMD", name: "Ahmedabad", isLive: false },
    ]);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });
});
