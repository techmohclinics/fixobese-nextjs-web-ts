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

const erpRow = (over: object = {}) => ({
  patient: "FXO-1",
  patient_name: "Anita Rao",
  age: 42,
  sex: "Female",
  focus: "Lower body & core",
  done: 2,
  total: 4,
  percent: 50,
  colour: "yellow",
  plan_status: "Active",
  ...over,
});

describe("TRN-004 trainer today route", () => {
  it("TC-TRN-004-20 maps the ERP's rows: the counts, ring colour and plan status come from the ERP, and none of its text is passed on", async () => {
    server.use(
      http.get(`${V1}portal.trainer.trainer_today`, () =>
        HttpResponse.json({
          data: {
            date: "2026-12-24",
            rows: [
              erpRow(),
              erpRow({
                patient: "FXO-2",
                patient_name: null,
                age: null,
                sex: null,
                focus: null,
                done: 0,
                percent: 0,
                colour: "grey",
                plan_status: "Ending soon",
              }),
            ],
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/trainer/today/route");
    const res = (await GET()) as Response;
    expect(res.status).toBe(200);
    const { data } = await res.json();
    expect(data.date).toBe("2026-12-24");
    expect(data.rows[0]).toEqual({
      patientId: "FXO-1",
      name: "Anita Rao",
      age: 42,
      sex: "Female",
      focus: "Lower body & core",
      done: 2,
      total: 4,
      percent: 50,
      colour: "yellow",
      planStatus: "ACTIVE",
    });
    expect(data.rows[1]).toMatchObject({
      name: null,
      focus: null,
      colour: "grey",
      planStatus: "ENDING_SOON",
    });
  });

  it("TC-TRN-004-21 a refusal comes back as a failure and a changed ERP answer as unavailable, never as an empty list", async () => {
    server.use(
      http.get(`${V1}portal.trainer.trainer_today`, () =>
        HttpResponse.json(
          { error: { code: "FORBIDDEN", message: "Needs trainer_home.view" } },
          { status: 403 },
        ),
      ),
    );
    const { GET } = await import("@/app/api/trainer/today/route");
    const denied = (await GET()) as Response;
    expect(denied.status).toBe(403);
    expect(await denied.text()).not.toContain("trainer_home");
    server.use(
      http.get(`${V1}portal.trainer.trainer_today`, () =>
        HttpResponse.json({
          data: { date: "2026-12-24", rows: [{ nope: 1 }] },
        }),
      ),
    );
    expect(((await GET()) as Response).status).toBe(503);
  });
});
