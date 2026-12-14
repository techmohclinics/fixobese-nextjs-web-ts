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

const call = async (id: string) => {
  const { GET } = await import("@/app/api/prescriptions/[id]/pdf/route");
  return GET(new Request("https://p.test/x"), {
    params: Promise.resolve({ id }),
  });
};

describe("TC-SHR-008-10 prescription PDF proxy", () => {
  it("TC-SHR-008-10 asks the ERP for a link and streams the bytes from this origin without the storage URL", async () => {
    server.use(
      http.get(`${V1}portal.prescriptions.pdf`, ({ request }) => {
        expect(new URL(request.url).searchParams.get("prescription")).toBe(
          "P1",
        );
        return HttpResponse.json({
          data: {
            url: "https://storage.test/file.pdf?sig=1",
            url_expires_in: 300,
            file_name: "RX-2026-0042.pdf",
          },
        });
      }),
      http.get(
        "https://storage.test/file.pdf",
        () =>
          new HttpResponse("%PDF-1.4 demo", {
            headers: { "Content-Type": "application/pdf" },
          }),
      ),
    );
    const res = await call("P1");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(await res.text()).toContain("%PDF-");
    expect(res.headers.get("location")).toBeNull();
  });

  it("TC-SHR-008-10 out-of-scope and unknown answer the same 404", async () => {
    const answer = async (status: number, code: string) => {
      server.use(
        http.get(`${V1}portal.prescriptions.pdf`, () =>
          HttpResponse.json({ error: { code, message: "x" } }, { status }),
        ),
      );
      const res = await call("P9");
      return [res.status, await res.text()];
    };
    expect(await answer(403, "OUT_OF_SCOPE")).toEqual(
      await answer(404, "NOT_FOUND"),
    );
  });

  it("TC-SHR-008-09 a missing file in storage is an error, never an empty PDF", async () => {
    server.use(
      http.get(`${V1}portal.prescriptions.pdf`, () =>
        HttpResponse.json({
          data: {
            url: "https://storage.test/gone.pdf",
            url_expires_in: 300,
            file_name: "RX-2026-0042.pdf",
          },
        }),
      ),
      http.get(
        "https://storage.test/gone.pdf",
        () => new HttpResponse(null, { status: 404 }),
      ),
    );
    expect((await call("P1")).status).toBe(502);
  });
});

describe("TC-SHR-009-14 medicine day route", () => {
  const day = async (query: string) => {
    const { GET } = await import("@/app/api/patients/[id]/medicines/day/route");
    return GET(new Request(`https://p.test/x${query}`), {
      params: Promise.resolve({ id: "FXO-1" }),
    });
  };
  it("TC-SHR-009-14 passes a future date to the ERP and maps groups; drops empty groups", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.medicines.day`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            day: "2027-01-05",
            empty: null,
            groups: [
              {
                heading: "Morning",
                window: "05:00 – 11:59",
                slot: "M",
                doses: [
                  { name: "A", strength: "1 mg", frequency: null, form: null },
                ],
              },
              {
                heading: "Night",
                window: "20:00 – 04:59",
                slot: "N",
                doses: [],
              },
            ],
          },
        });
      }),
    );
    const res = await day("?date=2027-01-05");
    expect(seen).toContain("patient=FXO-1");
    expect(seen).toContain("date=2027-01-05");
    expect((await res.json()).data.groups).toHaveLength(1);
  });
  it("TC-SHR-009-14 refuses a malformed date with 422 and sends nothing", async () => {
    expect((await day("?date=tomorrow")).status).toBe(422);
  });
  it("TC-SHR-009-14 out-of-scope answers 404", async () => {
    server.use(
      http.get(`${V1}portal.medicines.day`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await day("")).status).toBe(404);
  });
});

describe("TC-SHR-009b-14 dose history route", () => {
  const hist = async (query: string) => {
    const { GET } =
      await import("@/app/api/patients/[id]/medicines/history/route");
    return GET(new Request(`https://p.test/x${query}`), {
      params: Promise.resolve({ id: "FXO-1" }),
    });
  };
  it("TC-SHR-009b-14 forwards a valid status; refuses an unknown one", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.medicines.history`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({ data: { empty: null, courses: [] } });
      }),
    );
    expect((await hist("?status=Stopped")).status).toBe(200);
    expect(seen).toContain("status=Stopped");
    expect((await hist("?status=Gone")).status).toBe(422);
  });
});
