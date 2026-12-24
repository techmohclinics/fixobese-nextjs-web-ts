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

describe("TRN-005 trainer alert routes", () => {
  const post = (b: unknown, key: string | null = "k-1") =>
    new Request("https://p.test/x", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(key ? { "Idempotency-Key": key } : {}),
      },
      body: JSON.stringify(b),
    });
  const body = { patient: "FXO-1", kind: "no_plan", key: "A-1" };

  it("TC-TRN-005-21 the list keeps the patient, kind and key and drops the ERP's sentence", async () => {
    server.use(
      http.get(`${V1}portal.trainer.trainer_alerts`, () =>
        HttpResponse.json({
          data: {
            alerts: [
              {
                kind: "no_plan",
                patient: "FXO-1",
                patient_name: "Ravi Shah",
                key: "A-1",
                message: "Ravi Shah has no workout plan.",
                since: null,
              },
            ],
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/trainer/alerts/route");
    const res = (await GET()) as Response;
    const text = await res.text();
    expect(JSON.parse(text).data).toEqual([
      {
        key: "A-1",
        kind: "no_plan",
        patientId: "FXO-1",
        patientName: "Ravi Shah",
      },
    ]);
    expect(text).not.toContain("workout plan");
  });

  it("TC-TRN-005-22 dismiss forwards the three fields with the key; no key is 400; an unknown kind is 422; a patient or alert that is not theirs is 404", async () => {
    let sent: unknown = null;
    let key: string | null = null;
    server.use(
      http.post(
        `${V1}portal.trainer.dismiss_trainer_alert`,
        async ({ request }) => {
          const b = (await request.json()) as { patient: string };
          if (b.patient === "FXO-9")
            return HttpResponse.json(
              {
                error: {
                  code: "NOT_FOUND",
                  message:
                    "That alert is not about one of your patients today.",
                },
              },
              { status: 404 },
            );
          sent = b;
          key = request.headers.get("Idempotency-Key");
          return HttpResponse.json({ data: { dismissed: true } });
        },
      ),
    );
    const { POST } = await import("@/app/api/trainer/alerts/dismiss/route");
    expect(((await POST(post(body))) as Response).status).toBe(200);
    expect(sent).toEqual(body);
    expect(key).toBe("k-1");
    expect(((await POST(post(body, null))) as Response).status).toBe(400);
    expect(
      ((await POST(post({ ...body, kind: "inactive" }))) as Response).status,
    ).toBe(422);
    expect(
      ((await POST(post({ ...body, patient: "FXO-9" }))) as Response).status,
    ).toBe(404);
  });
});

describe("TRN-006 trainer patients route", () => {
  it("TC-TRN-006-20 sends the plan status, search and page to the ERP in its own names, and refuses a bad status or page size before the ERP", async () => {
    let seen = "";
    let called = 0;
    server.use(
      http.get(`${V1}portal.trainer.trainer_patients`, ({ request }) => {
        called += 1;
        seen = new URL(request.url).search;
        return HttpResponse.json({
          data: { page: 2, page_size: 100, total: 0, rows: [] },
        });
      }),
    );
    const { GET } = await import("@/app/api/trainer/patients/route");
    const ok = (await GET(
      new Request(
        "https://p.test/x?planStatus=ending_soon&search=%2091&page=2&pageSize=100",
      ),
    )) as Response;
    expect(ok.status).toBe(200);
    expect(seen).toContain("plan_status=ending_soon");
    expect(seen).toContain("page=2");
    expect(seen).toContain("page_size=100");
    expect(seen).toContain("search=91");
    for (const bad of [
      "planStatus=draft",
      "pageSize=50",
      "page=0",
      `search=${"a".repeat(141)}`,
    ])
      expect(
        ((await GET(new Request(`https://p.test/x?${bad}`))) as Response)
          .status,
        bad,
      ).toBe(422);
    expect(called).toBe(1);
  });

  it("TC-TRN-006-21 a refusal from the ERP is a failure; a patient it does not list is simply not there", async () => {
    server.use(
      http.get(`${V1}portal.trainer.trainer_patients`, () =>
        HttpResponse.json(
          { error: { code: "FORBIDDEN", message: "Needs trainer_home.view" } },
          { status: 403 },
        ),
      ),
    );
    const { GET } = await import("@/app/api/trainer/patients/route");
    const res = (await GET(new Request("https://p.test/x"))) as Response;
    expect(res.status).toBe(403);
    expect(await res.text()).not.toContain("trainer_home");
  });
});
