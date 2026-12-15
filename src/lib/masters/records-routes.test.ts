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
const erpMed = {
  id: "Semaglutide",
  medication: "Semaglutide",
  generic_name: "Semaglutide",
  dosage_form: "Injection",
  strengths: ["0.25 mg"],
  default_dosage: null,
  default_duration: null,
  app_label: null,
  when_to_take: "Any time",
  active: true,
  unit: "mg",
  modified: "m",
  updated: "2026-12-10T10:00:00Z",
};
const fail = (code: string, status: number, extra: object = {}) =>
  HttpResponse.json(
    { error: { code, message: "ERP sentence", ...extra } },
    { status },
  );

describe("END-005 to END-007 routes", () => {
  it("TC-END-006-08 medications GET returns rows with the lists; POST sends the ERP body with strengths as one string", async () => {
    let body: Record<string, unknown> = {};
    server.use(
      http.get(`${V1}portal.masters.medications`, () =>
        HttpResponse.json({ data: { count: 1, medications: [erpMed] } }),
      ),
      http.get(`${V1}portal.masters.dosage_forms`, () =>
        HttpResponse.json({
          data: {
            count: 1,
            dosage_forms: [
              {
                id: "Injection",
                dosage_form: "Injection",
                modified: "m",
                updated: "u",
              },
            ],
          },
        }),
      ),
      http.get(`${V1}portal.masters.dosages`, () =>
        HttpResponse.json({
          data: {
            count: 1,
            dosages: [{ id: "BID", dosage: "BID", weekly: false }],
          },
        }),
      ),
      http.get(`${V1}portal.masters.durations`, () =>
        HttpResponse.json({ data: { count: 1, durations: [{ id: "3 Day" }] } }),
      ),
      http.get(`${V1}portal.masters.medication_options`, () =>
        HttpResponse.json({
          data: { periods: [], units: [], when_to_take: [] },
        }),
      ),
      http.post(`${V1}portal.masters.save_medication`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ data: erpMed });
      }),
    );
    const { GET, POST } = await import("@/app/api/masters/medications/route");
    const data = (await (await GET()).json()).data;
    expect(data.rows[0]).toMatchObject({
      id: "Semaglutide",
      strengths: ["0.25 mg"],
      active: true,
    });
    expect(data.options).toEqual({
      dosageForms: ["Injection"],
      dosages: ["BID"],
      durations: ["3 Day"],
    });
    await POST(
      send({
        name: "Semaglutide",
        dosageForm: "Injection",
        strengths: "0.25 mg, 0.5 mg",
        whenToTake: "Any time",
        active: false,
        actor: "x",
      }),
    );
    expect(body).toMatchObject({
      medication: "Semaglutide",
      strengths: "0.25 mg, 0.5 mg",
      active: false,
      generic_name: null,
    });
    expect(body).not.toHaveProperty("actor");
  });

  it("TC-END-006-06 a rule message with no field is returned as the form message; a field message goes to its field", async () => {
    const { POST } = await import("@/app/api/masters/medications/route");
    const input = {
      name: "X",
      dosageForm: "Injection",
      strengths: "5",
      whenToTake: "Any time",
      active: true,
    };
    server.use(
      http.post(`${V1}portal.masters.save_medication`, () =>
        fail("VALIDATION_ERROR", 422, {
          message:
            "Row 1: write a strength as an amount and a unit, for example 0.5 mg.",
        }),
      ),
    );
    expect((await (await POST(send(input))).json()).error.fieldErrors).toEqual({
      form: [
        "Row 1: write a strength as an amount and a unit, for example 0.5 mg.",
      ],
    });
    server.use(
      http.post(`${V1}portal.masters.save_medication`, () =>
        fail("VALIDATION_ERROR", 422, {
          fields: { medication: "A record with this name already exists." },
        }),
      ),
    );
    expect((await (await POST(send(input))).json()).error.fieldErrors).toEqual({
      name: ["A record with this name already exists."],
    });
  });

  it("TC-END-006-09 a bad input is refused before the ERP: unknown when-to-take, 101-character name", async () => {
    const { POST } = await import("@/app/api/masters/medications/route");
    const good = {
      name: "X",
      dosageForm: "Injection",
      strengths: "5 mg",
      whenToTake: "Any time",
      active: true,
    };
    expect((await POST(send({ ...good, whenToTake: "Whenever" }))).status).toBe(
      400,
    );
    expect((await POST(send({ ...good, name: "a".repeat(101) }))).status).toBe(
      400,
    );
  });

  it("TC-END-005-06 dosage save sends numbers and HH:MM and validates the same limits", async () => {
    let body: Record<string, unknown> = {};
    server.use(
      http.post(`${V1}portal.masters.save_dosage`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          data: {
            id: "BID",
            dosage: "BID",
            app_label: "Twice daily",
            weekly: false,
            per_day: 1,
            modified: "m",
            updated: "2026-12-10T10:00:00Z",
            times: [{ strength: 1, time: "09:00:00", slot: "Morning" }],
          },
        });
      }),
    );
    const { POST } = await import("@/app/api/masters/dosages/route");
    const ok = {
      name: "BID",
      appLabel: "Twice daily",
      weekly: false,
      times: [{ strength: 1, time: "09:00" }],
    };
    const res = await POST(send(ok));
    expect(body).toEqual({
      dosage: "BID",
      app_label: "Twice daily",
      weekly: false,
      times: [{ strength: 1, time: "09:00" }],
    });
    expect((await res.json()).data.times[0]).toEqual({
      strength: 1,
      time: "09:00",
      slot: "Morning",
    });
    for (const bad of [
      { ...ok, times: [] },
      { ...ok, times: [{ strength: 0, time: "09:00" }] },
      { ...ok, times: [{ strength: 1, time: "24:00" }] },
      { ...ok, appLabel: "x".repeat(31) },
    ])
      expect((await POST(send(bad))).status).toBe(400);
  });

  it("TC-END-007-06 lab test: ERP field errors map to the form's names; GET carries the options", async () => {
    server.use(
      http.get(`${V1}portal.masters.lab_tests`, () =>
        HttpResponse.json({ data: { count: 0, lab_tests: [] } }),
      ),
      http.get(`${V1}portal.masters.lab_test_options`, () =>
        HttpResponse.json({ data: { oasis_fields: ["hba1c"], units: ["%"] } }),
      ),
      http.post(`${V1}portal.masters.save_lab_test`, () =>
        fail("VALIDATION_ERROR", 422, {
          fields: {
            oasis_field: "The OASIS field hba1c is already used by HbA1c.",
          },
        }),
      ),
    );
    const { GET, POST } = await import("@/app/api/masters/lab-tests/route");
    expect((await (await GET()).json()).data.options).toEqual({
      oasisFields: ["hba1c"],
      units: ["%"],
    });
    const res = await POST(
      send({ name: "X", unit: "%", oasisField: "hba1c", active: true }),
    );
    expect(res.status).toBe(422);
    expect((await res.json()).error.fieldErrors).toEqual({
      oasisField: ["The OASIS field hba1c is already used by HbA1c."],
    });
  });

  it("TC-END-007-07 delete of a record with values or in use is 409 master_in_use with the ERP's sentence; stale is 409", async () => {
    const { POST } = await import("@/app/api/masters/lab-tests/delete/route");
    server.use(
      http.post(`${V1}portal.masters.delete_lab_test`, () =>
        fail("VALIDATION_ERROR", 422, {
          message:
            "HbA1c has values, so it can't be deleted. Make it inactive or rename it.",
        }),
      ),
    );
    const res = await POST(send({ id: "HbA1c", modified: "m" }));
    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.error.code).toBe("master_in_use");
    expect(body.error.details.message).toMatch(/has values/);
    server.use(
      http.post(`${V1}portal.masters.delete_lab_test`, () =>
        fail("CONFLICT", 409),
      ),
    );
    expect(
      (await (await POST(send({ id: "HbA1c", modified: "m" }))).json()).error
        .code,
    ).toBe("conflict");
  });
});
