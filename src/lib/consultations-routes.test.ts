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

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const post = (headers: Record<string, string> = {}) =>
  new Request("https://p.test/x", { method: "POST", headers });

describe("SHR-010 consultation routes", () => {
  it("TC-SHR-010-16 the list is the ERP's own-visits list, paged, with no scope parameter forwarded", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.scheduling.consultations`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            today: { count: 0, rows: [], empty: "No consultations today." },
            upcoming: {
              count: 0,
              page: 2,
              page_size: 25,
              rows: [],
              empty: "x",
            },
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/consultations/route");
    const res = await GET(
      new Request(
        "https://p.test/api/consultations?page=2&practitioner=P9&clinic=C",
      ),
    );
    expect(res.status).toBe(200);
    expect(seen).toContain("page=2");
    expect(seen).not.toMatch(/practitioner|clinic/);
  });

  it("TC-SHR-010-12 mark attended forwards the idempotency key; a second call's 409 comes back as a stable code", async () => {
    let key: string | null = null;
    server.use(
      http.post(`${V1}portal.scheduling.mark_attended`, ({ request }) => {
        key = request.headers.get("idempotency-key");
        return HttpResponse.json(
          { error: { code: "OUTCOME_RECORDED", message: "x" } },
          { status: 409 },
        );
      }),
    );
    const { POST } =
      await import("@/app/api/consultations/[id]/attended/route");
    const res = await POST(post({ "Idempotency-Key": "k1" }), ctx("A1"));
    expect(key).toBe("k1");
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("outcome_recorded");
  });

  it("TC-SHR-010-11 a visit that has not started maps to visit_not_started", async () => {
    server.use(
      http.post(`${V1}portal.scheduling.mark_attended`, () =>
        HttpResponse.json(
          { error: { code: "VISIT_NOT_STARTED", message: "x" } },
          { status: 409 },
        ),
      ),
    );
    const { POST } =
      await import("@/app/api/consultations/[id]/attended/route");
    expect((await (await POST(post(), ctx("A1"))).json()).error.code).toBe(
      "visit_not_started",
    );
  });

  it("TC-SHR-010-06 join returns an allowed link", async () => {
    server.use(
      http.post(`${V1}portal.scheduling.join`, () =>
        HttpResponse.json({
          data: {
            appointment: "A1",
            url: "https://us02web.zoom.us/j/1?pwd=a",
            provider: "zoom",
          },
        }),
      ),
    );
    const { POST } = await import("@/app/api/consultations/[id]/join/route");
    const res = await POST(post(), ctx("A1"));
    expect((await res.json()).data.url).toContain("zoom.us");
  });

  it("TC-SHR-010-08 join refuses a link whose host is not on the allow-list", async () => {
    server.use(
      http.post(`${V1}portal.scheduling.join`, () =>
        HttpResponse.json({
          data: {
            appointment: "A1",
            url: "https://zoom.us.evil.example/j/1",
            provider: "zoom",
          },
        }),
      ),
    );
    const { POST } = await import("@/app/api/consultations/[id]/join/route");
    const res = await POST(post(), ctx("A1"));
    expect(res.status).toBe(409);
    expect(await res.text()).not.toContain("evil");
  });

  it("TC-SHR-010-16 another practitioner's visit answers 404, same as a missing one", async () => {
    server.use(
      http.post(`${V1}portal.scheduling.join`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    const { POST } = await import("@/app/api/consultations/[id]/join/route");
    expect((await POST(post(), ctx("A9"))).status).toBe(404);
  });
});
