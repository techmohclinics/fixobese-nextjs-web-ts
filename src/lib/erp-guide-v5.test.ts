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

const emptyList = {
  chip: "all",
  page: 1,
  page_size: 20,
  total: 0,
  pending: 0,
  rows: [],
};

describe("ERP guide v5 (web gaps W2 to W14)", () => {
  it("TC-SHR-011-30 the patient list sends sort only when it is not the default, and keeps the flag entries", async () => {
    const seen: string[] = [];
    server.use(
      http.get(`${V1}portal.patient.patients`, ({ request }) => {
        seen.push(new URL(request.url).search);
        return HttpResponse.json({ data: emptyList });
      }),
    );
    const { GET } = await import("@/app/api/patients/route");
    await GET(new Request("https://p.test/api/patients?sort=name"));
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((q) => q.includes("sort=name"))).toBe(true);
    seen.length = 0;
    await GET(new Request("https://p.test/api/patients"));
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.some((q) => q.includes("sort="))).toBe(false);
    const res = await GET(new Request("https://p.test/api/patients?sort=bad"));
    expect(res.status).toBe(422);

    const { mapPatientList } = await import("@/lib/patient/erp-patients");
    const out = mapPatientList({
      ...emptyList,
      total: 1,
      rows: [
        {
          id: "FXO-0012",
          full_name: "Rohan Desai",
          onboarding: { status: "Onboarding complete", sections_done: 5 },
          score: null,
          is_active: true,
          next_visit: null,
          flag: {
            reasons: ["Persistent nausea"],
            since: "2026-12-13",
            entries: [{ reason: "Persistent nausea", days: 3 }],
          },
        },
      ],
    });
    expect(out.rows[0].flag?.entries).toEqual([
      { reason: "Persistent nausea", days: 3 },
    ]);
  });

  it("TC-END-027-20 referral search and active-only are forwarded to the ERP", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.referrals.cards`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({
          data: { cards: [], total: 0, page: 1, page_size: 20 },
        });
      }),
    );
    const { GET } = await import("@/app/api/referrals/route");
    const res = await GET(
      new Request("https://p.test/api/referrals?search=asha&activeOnly=true"),
    );
    expect(res.status).toBe(200);
    expect(seen).toContain("search=asha");
    expect(seen).toContain("active_only=true");
    const bad = await GET(
      new Request("https://p.test/api/referrals?activeOnly=maybe"),
    );
    expect(bad.status).toBe(422);
  });

  it("TC-END-013-31 the medicines card keeps the step in force and the next step", async () => {
    const { mapPrescriptionsCard } =
      await import("@/lib/patient/erp-prescriptions");
    const step = {
      start: "2026-12-01",
      until: "2026-12-28",
      dosage_label: "Twice a day",
      strength_label: "500 mg",
      weekly: false,
      weekly_day: null,
    };
    const out = mapPrescriptionsCard({
      can_prescribe: true,
      prescriptions: [],
      medicines: [
        {
          name: "Metformin",
          dose: "500 mg · Twice a day",
          issued_on: null,
          prescriber: null,
          status: "Ongoing",
          steps: [],
          current: step,
          next: { ...step, start: "2026-12-29", until: "2027-01-25" },
        },
        {
          name: "Old",
          dose: "x",
          issued_on: null,
          prescriber: null,
          status: "Finished",
          steps: [],
        },
      ],
    });
    expect(out.medicines[0].current).toEqual({
      start: "2026-12-01",
      until: "2026-12-28",
      dosageLabel: "Twice a day",
      strengthLabel: "500 mg",
      weeklyDay: null,
    });
    expect(out.medicines[0].next?.start).toBe("2026-12-29");
    expect(out.medicines[1].current).toBeNull();
  });
});
