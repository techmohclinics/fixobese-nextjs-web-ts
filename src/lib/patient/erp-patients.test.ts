// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { mapPatientList } from "@/lib/patient/erp-patients";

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

const row = (over: object = {}) => ({
  id: "FXO-0012",
  full_name: "Rohan Desai",
  onboarding: { status: "Pending clinic", sections_done: 5 },
  score: { percent: 42, band: "Moderate" },
  is_active: true,
  next_visit: { starts_at: "2026-12-15T05:30:00Z", mode: "Online" },
  flag: null,
  x_secret: "drop me",
  ...over,
});
const page = (rows = [row()]) => ({
  chip: "all",
  page: 1,
  page_size: 20,
  total: rows.length,
  pending: 9,
  rows,
});

describe("TC-SHR-011-02 list mapping", () => {
  it("TC-SHR-011-02 maps rows, strips unknown fields and keeps the pending count", () => {
    const out = mapPatientList(page());
    expect(out.pending).toBe(9);
    expect(out.rows[0]).toEqual({
      id: "FXO-0012",
      name: "Rohan Desai",
      onboarding: { status: "PENDING_CLINIC", done: 5 },
      score: { percent: 42, band: "MODERATE" },
      active: true,
      nextVisit: { startsAt: "2026-12-15T05:30:00Z", mode: "Online" },
    });
    expect(JSON.stringify(out)).not.toContain("x_secret");
  });

  it("TC-SHR-011-02 a missing id or an unknown onboarding status is a contract error", () => {
    expect(() => mapPatientList(page([row({ id: undefined })]))).toThrow();
    expect(() =>
      mapPatientList(
        page([row({ onboarding: { status: "Weird", sections_done: 1 } })]),
      ),
    ).toThrow();
  });
});

describe("TC-SHR-011-03 patient list route", () => {
  it("TC-SHR-011-04 forwards chip, search and paging; drops scope parameters", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.patient.patients`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({ data: page() });
      }),
    );
    const { GET } = await import("@/app/api/patients/route");
    const res = await GET(
      new Request(
        "https://p.test/api/patients?chip=active&search=fxo-004&pageSize=100&clinic=C&userId=E2&role=ADMIN",
      ),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(seen).toContain("chip=active");
    expect(seen).toContain("search=fxo-004");
    expect(seen).toContain("page_size=100");
    expect(seen).not.toMatch(/clinic|userId|role/);
  });

  it("TC-SHR-011-04 a page size of 50 is refused with 422", async () => {
    const { GET } = await import("@/app/api/patients/route");
    const res = await GET(
      new Request("https://p.test/api/patients?pageSize=50"),
    );
    expect(res.status).toBe(422);
  });

  it("TC-SHR-011-07 a response missing the id answers 503, never raw data", async () => {
    server.use(
      http.get(`${V1}portal.patient.patients`, () =>
        HttpResponse.json({ data: page([row({ id: undefined })]) }),
      ),
    );
    const { GET } = await import("@/app/api/patients/route");
    const res = await GET(new Request("https://p.test/api/patients"));
    expect(res.status).toBe(503);
    expect(await res.text()).not.toContain("Rohan");
  });

  it("TC-SHR-011-06 a 403 from the ERP surfaces as a forbidden failure", async () => {
    server.use(
      http.get(`${V1}portal.patient.patients`, () =>
        HttpResponse.json(
          { error: { code: "FORBIDDEN", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    const { GET } = await import("@/app/api/patients/route");
    const res = await GET(new Request("https://p.test/api/patients"));
    expect(res.status).toBe(403);
  });
});
