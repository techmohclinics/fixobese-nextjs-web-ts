// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

const BASE = "https://erp.fixobese.test";
const V1 = `${BASE}/api/method/fixobese.api.v1.portal.`;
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
const id = { params: Promise.resolve({ id: "FXO-1" }) };
const refuse = (code: string) =>
  HttpResponse.json({ error: { code, message: "ERP text" } }, { status: 403 });

describe("ADM-081 and ADM-083 Activity routes", () => {
  it("TC-ADM-083-08 the day and week routes need a valid date, send patient and date, and map the answer", async () => {
    let asked = "";
    server.use(
      http.get(`${V1}activity.activity_day`, ({ request }) => {
        asked = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            date: "2026-12-17",
            summary: { done: 0, total: 0, percent: null },
            day: {
              plan_name: null,
              rest_day: false,
              focus: null,
              trainer_exercises: [],
              personal_exercises: [],
            },
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/patients/[id]/activity-day/route");
    expect((await GET(new Request("http://x/a"), id)).status).toBe(422);
    expect(
      (await GET(new Request("http://x/a?date=tomorrow"), id)).status,
    ).toBe(422);
    const ok = await GET(new Request("http://x/a?date=2026-12-17"), id);
    expect(ok.status).toBe(200);
    expect(asked).toContain("patient=FXO-1");
    expect(asked).toContain("date=2026-12-17");
    expect((await ok.json()).data).toMatchObject({
      trainer: [],
      personal: [],
      restDay: false,
    });
    const week = await import("@/app/api/patients/[id]/week-grid/route");
    expect(
      (await week.GET(new Request("http://x/a?date=bad"), id)).status,
    ).toBe(422);
  });

  it("TC-ADM-083-09 a patient or log outside the user's clinics is 404, a refusal keeps no ERP text, and nothing but reads is offered", async () => {
    server.use(
      http.get(`${V1}activity.patient_summary`, () => refuse("OUT_OF_SCOPE")),
      http.get(`${V1}exercise_logs.exercise_log`, () => refuse("FORBIDDEN")),
    );
    const sum = await import("@/app/api/patients/[id]/activity-summary/route");
    expect((await sum.GET(new Request("http://x/a"), id)).status).toBe(404);
    const log = await import("@/app/api/exercise-logs/[log]/route");
    const res = await log.GET(new Request("http://x/a"), {
      params: Promise.resolve({ log: "L1" }),
    });
    expect(res.status).toBe(403);
    expect(JSON.stringify(await res.json())).not.toContain("ERP text");
    for (const m of [
      sum,
      log,
      await import("@/app/api/patients/[id]/activity-day/route"),
      await import("@/app/api/patients/[id]/week-grid/route"),
    ])
      expect(
        Object.keys(m).filter((k) =>
          ["POST", "PUT", "PATCH", "DELETE"].includes(k),
        ),
      ).toEqual([]);
  });
});
