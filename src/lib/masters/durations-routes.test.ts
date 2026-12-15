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
const send = (body: unknown) =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const row = {
  id: "3 Day",
  number: 3,
  period: "Day",
  modified: "m",
  updated: "2026-12-10T10:00:00Z",
};

describe("END-004 duration routes", () => {
  it("TC-END-004-07 lists durations and adds with number and period only", async () => {
    let body: unknown;
    server.use(
      http.get(`${V1}portal.masters.durations`, () =>
        HttpResponse.json({ data: { count: 1, durations: [row] } }),
      ),
      http.post(`${V1}portal.masters.add_duration`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ data: row });
      }),
    );
    const { GET, POST } = await import("@/app/api/masters/durations/route");
    expect((await (await GET()).json()).data[0].id).toBe("3 Day");
    const res = await POST(send({ number: 3, period: "Day", actor: "x" }));
    expect(body).toEqual({ number: 3, period: "Day" });
    expect((await res.json()).data.id).toBe("3 Day");
  });

  it("TC-END-004-08 a bad number or period is refused before the ERP; a duplicate is a field error on number", async () => {
    const { POST } = await import("@/app/api/masters/durations/route");
    for (const bad of [
      { number: 0, period: "Day" },
      { number: 1.5, period: "Day" },
      { number: 3, period: "Year" },
    ])
      expect((await POST(send(bad))).status).toBe(400);
    server.use(
      http.post(`${V1}portal.masters.add_duration`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "x",
              fields: { number: "A record with this name already exists." },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const res = await POST(send({ number: 3, period: "Day" }));
    expect(res.status).toBe(422);
    expect((await res.json()).error.fieldErrors).toEqual({
      number: ["A record with this name already exists."],
    });
  });

  it("TC-END-004-06 delete: in use is 409 master_in_use", async () => {
    server.use(
      http.post(`${V1}portal.masters.delete_duration`, () =>
        HttpResponse.json(
          { error: { code: "VALIDATION_ERROR", message: "in use" } },
          { status: 422 },
        ),
      ),
    );
    const { POST } = await import("@/app/api/masters/durations/delete/route");
    const res = await POST(send({ id: "3 Day", modified: "m" }));
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("master_in_use");
  });
});
