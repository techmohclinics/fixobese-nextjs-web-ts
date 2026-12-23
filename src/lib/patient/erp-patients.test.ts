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
      flag: null,
      activityPlan: null,
    });
    expect(JSON.stringify(out)).not.toContain("x_secret");
  });

  it("TC-SHR-011-14 guide v2: 'Skipped by patient' is a known status, and an open wellbeing flag is carried through", () => {
    const flag = {
      reasons: ["Persistent nausea", "Very bad mood"],
      since: "2026-12-13",
    };
    const out = mapPatientList(
      page([
        row({
          onboarding: { status: "Skipped by patient", sections_done: 2 },
          flag,
        }),
      ]),
    );
    expect(out.rows[0].onboarding).toEqual({
      status: "SKIPPED_BY_PATIENT",
      done: 2,
    });
    expect(out.rows[0].flag).toEqual({ ...flag, entries: null });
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

describe("TC-SHR-011-06 patient overview route", () => {
  const overview = {
    header: {
      id: "FXO-0012",
      full_name: "Rohan Desai",
      sex: "Male",
      age: 41,
      clinic: { id: "C1", name: "Clinic A · Surat" },
      is_active: true,
      onboarding: {},
    },
    secret: "x",
  };
  const call = async (id: string) => {
    const { GET } = await import("@/app/api/patients/[id]/route");
    return GET(new Request(`https://p.test/api/patients/${id}`), {
      params: Promise.resolve({ id }),
    });
  };

  it("TC-SHR-011-06 maps the header and sends the patient id", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.patient.overview`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({ data: overview });
      }),
    );
    const res = await call("FXO-0012");
    expect(seen).toContain("patient=FXO-0012");
    expect((await res.json()).data).toEqual({
      header: {
        id: "FXO-0012",
        name: "Rohan Desai",
        sex: "M",
        age: 41,
        clinic: "Clinic A · Surat",
        active: true,
      },
      careTeam: null,
      visits: null,
      assessment: null,
      values: null,
      records: null,
      wellbeing: null,
      diet: null,
      activity: null,
    });
  });

  it("TC-SHR-011-06 an out-of-scope and a missing patient answer the same 404", async () => {
    const answer = async (status: number, code: string) => {
      server.use(
        http.get(`${V1}portal.patient.overview`, () =>
          HttpResponse.json({ error: { code, message: "x" } }, { status }),
        ),
      );
      const res = await call("FXO-0999");
      return [res.status, await res.text()];
    };
    const a = await answer(403, "OUT_OF_SCOPE");
    const b = await answer(404, "NOT_FOUND");
    expect(a).toEqual(b);
    expect(a[0]).toBe(404);
    expect(a[1]).not.toContain("FXO-0999");
  });
});

describe("ADM-087 activity plan in the list", () => {
  it("TC-ADM-087-04 maps the plan status and days left; a missing plan is null; the filter query accepts only the ERP's words", async () => {
    const { mapPatientList, patientListQuerySchema } =
      await import("./erp-patients");
    const base = { chip: "all", page: 1, page_size: 20, total: 2, pending: 0 };
    const row = (id: string, plan?: object | null) => ({
      id,
      full_name: id,
      onboarding: { status: "Onboarding complete", sections_done: 5 },
      score: null,
      is_active: true,
      next_visit: null,
      ...(plan === undefined ? {} : { activity_plan: plan }),
    });
    const out = mapPatientList({
      ...base,
      rows: [row("A", { status: "Ending soon", days_left: 5 }), row("B")],
    });
    expect(out.rows[0].activityPlan).toEqual({
      status: "ending_soon",
      daysLeft: 5,
    });
    expect(out.rows[1].activityPlan).toBeNull();
    expect(
      patientListQuerySchema.safeParse({ activityPlan: "no_trainer" }).success,
    ).toBe(true);
    expect(
      patientListQuerySchema.safeParse({ activityPlan: "bogus" }).success,
    ).toBe(false);
  });
});
