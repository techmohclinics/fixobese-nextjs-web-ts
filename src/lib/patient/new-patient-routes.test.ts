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

describe("ADM-011 clinics route", () => {
  it("TC-ADM-011-11 returns the clinics the server allows, with the not-live flag, uncached", async () => {
    server.use(
      http.get(`${V1}portal.patient.clinics`, () =>
        HttpResponse.json({
          data: {
            clinics: [
              { id: "SUR", name: "Surat", code: "SUR", is_live: true },
              { id: "AMD", name: "Ahmedabad", code: null, is_live: false },
            ],
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/patients/clinics/route");
    const res = (await GET()) as Response;
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect((await res.json()).data.clinics).toEqual([
      { id: "SUR", name: "Surat", isLive: true },
      { id: "AMD", name: "Ahmedabad", isLive: false },
    ]);
  });

  it("TC-ADM-011-12 a refusal from the server is passed on, an odd answer is 503", async () => {
    server.use(
      http.get(`${V1}portal.patient.clinics`, () =>
        HttpResponse.json(
          { error: { code: "FORBIDDEN", message: "No" } },
          { status: 403 },
        ),
      ),
    );
    const { GET } = await import("@/app/api/patients/clinics/route");
    expect(((await GET()) as Response).status).toBe(403);
    server.use(
      http.get(`${V1}portal.patient.clinics`, () =>
        HttpResponse.json({ data: { nope: 1 } }),
      ),
    );
    expect(((await GET()) as Response).status).toBe(503);
  });
});

const body = {
  firstName: "Rohan",
  middleName: "",
  lastName: "Desai",
  dateOfBirth: "1990-02-03",
  gender: "Male",
  mobile: "9876543210",
  email: "",
  clinic: "SUR",
  bloodGroup: null,
  reportPreference: null,
  whatsapp: false,
  sendAppLink: true,
};
const post = (key: string | null, payload: unknown = body) =>
  new Request("https://p.test/api/patients", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: JSON.stringify(payload),
  });
const erpCreated = {
  id: "FXO-0042",
  full_name: "Rohan Desai",
  mobile: "9876543210",
  clinic: "SUR",
  is_active: true,
  joined_via: "Clinic",
  onboarding_status: "Awaiting patient",
  app_link_requested: false,
};

describe("ADM-013 create patient route", () => {
  it("TC-ADM-013-01 sends the ERP body with the key, never asks for the link without consent, and maps the answer", async () => {
    let sent: Record<string, unknown> = {};
    let key: string | null = null;
    server.use(
      http.post(`${V1}portal.patient.create`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        key = request.headers.get("Idempotency-Key");
        return HttpResponse.json({ data: erpCreated });
      }),
    );
    const { POST } = await import("@/app/api/patients/route");
    const res = (await POST(post("key-1"))) as Response;
    expect(key).toBe("key-1");
    expect(sent).toMatchObject({
      first_name: "Rohan",
      middle_name: null,
      date_of_birth: "1990-02-03",
      clinic: "SUR",
      whatsapp: false,
      send_app_link: false,
    });
    expect((await res.json()).data).toEqual({
      id: "FXO-0042",
      name: "Rohan Desai",
      mobile: "9876543210",
      active: true,
      onboardingStatus: "Awaiting patient",
      appLinkRequested: false,
    });
  });

  it("TC-ADM-013-07 the link is asked for only when consent is given too", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(`${V1}portal.patient.create`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ data: erpCreated });
      }),
    );
    const { POST } = await import("@/app/api/patients/route");
    await POST(post("k", { ...body, whatsapp: true }));
    expect(sent.send_app_link).toBe(true);
  });

  it("TC-ADM-013-08 a call without a key or with a bad body never reaches the ERP", async () => {
    let calls = 0;
    server.use(
      http.post(`${V1}portal.patient.create`, () => {
        calls += 1;
        return HttpResponse.json({ data: erpCreated });
      }),
    );
    const { POST } = await import("@/app/api/patients/route");
    expect(((await POST(post(null))) as Response).status).toBe(400);
    expect(
      ((await POST(post("k", { ...body, mobile: "123" }))) as Response).status,
    ).toBe(400);
    expect(calls).toBe(0);
  });

  it("TC-ADM-013-09 a user without patient.create gets the ERP's 403; a clinic that is not theirs is out_of_scope", async () => {
    server.use(
      http.post(`${V1}portal.patient.create`, () =>
        HttpResponse.json(
          { error: { code: "FORBIDDEN", message: "No" } },
          { status: 403 },
        ),
      ),
    );
    const { POST } = await import("@/app/api/patients/route");
    expect(((await POST(post("k"))) as Response).status).toBe(403);
    server.use(
      http.post(`${V1}portal.patient.create`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "Not yours" } },
          { status: 403 },
        ),
      ),
    );
    const res = (await POST(post("k2"))) as Response;
    expect(res.status).toBe(403);
    expect((await res.json()).error.code).toBe("out_of_scope");
  });
});

describe("ADM-014 create error mapping", () => {
  it("TC-ADM-014-09 the ERP's field messages become fixed codes and no ERP text is sent on", async () => {
    const { mapCreateFieldErrors } =
      await import("@/lib/patient/erp-new-patient");
    expect(
      mapCreateFieldErrors({
        mobile:
          "A patient with this mobile number already exists. Open their record from Patients instead.",
        uid: "Another patient already has this identification number.",
        send_app_link: "The patient hasn't agreed to WhatsApp messages.",
        date_of_birth: "Patients must be 18 or older.",
      }),
    ).toEqual({
      mobile: "duplicate",
      uid: "duplicate",
      sendAppLink: "whatsapp_not_agreed",
      dateOfBirth: "invalid",
    });
    expect(
      mapCreateFieldErrors({
        mobile:
          "This number belongs to a patient of another clinic. You can book a visit for them with this number.",
        send_app_link: "The app link isn't set up yet. Save without it.",
        clinic: "Choose a clinic from the list.",
      }),
    ).toEqual({
      mobile: "other_clinic",
      sendAppLink: "link_not_configured",
      clinic: "invalid",
    });
  });
});

describe("ADM-014 create route failures", () => {
  it("TC-ADM-014-10 a 422 sends field codes only; a 429 sends retryIn; a 409 keeps its code", async () => {
    const { POST } = await import("@/app/api/patients/route");
    const answer = (status: number, error: object) =>
      server.use(
        http.post(`${V1}portal.patient.create`, () =>
          HttpResponse.json({ error }, { status }),
        ),
      );
    answer(422, {
      code: "VALIDATION_ERROR",
      message: "x",
      fields: { mobile: "This number belongs to a patient of another clinic." },
    });
    let res = (await POST(post("a"))) as Response;
    let body = await res.json();
    expect(res.status).toBe(422);
    expect(body.error.details.fields).toEqual({ mobile: "other_clinic" });
    expect(JSON.stringify(body)).not.toContain("belongs");
    answer(429, {
      code: "RATE_LIMITED",
      message: "x",
      details: { retry_in: 600 },
    });
    res = (await POST(post("b"))) as Response;
    body = await res.json();
    expect(res.status).toBe(429);
    expect(body.error.code).toBe("rate_limited");
    expect(body.error.details.retryIn).toBe(600);
    answer(409, { code: "REQUEST_IN_PROGRESS", message: "x" });
    res = (await POST(post("c"))) as Response;
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("request_in_progress");
  });
});

describe("ADM-016 send app link route", () => {
  it("TC-ADM-016-07 sends patient and patient_agreed with the key; refusals become fixed codes; out of scope is 403", async () => {
    let sent: unknown = null;
    let key: string | null = null;
    server.use(
      http.post(`${V1}portal.patient.send_app_link`, async ({ request }) => {
        sent = await request.json();
        key = request.headers.get("Idempotency-Key");
        return HttpResponse.json({
          data: {
            id: "FXO-1",
            status: "invited",
            whatsapp: true,
            can_send_link: true,
            mobile: "9876543210",
            app_link_sent_at: "2026-12-15T10:00:00.000Z",
            joined: "clinic_link_sent",
            consent: null,
            last_active_at: null,
            reminders: null,
            signed_up_at: null,
          },
        });
      }),
    );
    const { POST } = await import("@/app/api/patients/[id]/app-link/route");
    const call = (body: object, k: string | null = "k1") =>
      POST(
        new Request("https://p.test/x", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...(k ? { "Idempotency-Key": k } : {}),
          },
          body: JSON.stringify(body),
        }),
        { params: Promise.resolve({ id: "FXO-1" }) },
      ) as Promise<Response>;
    const ok = await call({ patientAgreed: true });
    expect((await ok.json()).data.status).toBe("invited");
    expect(sent).toEqual({ patient: "FXO-1", patient_agreed: true });
    expect(key).toBe("k1");
    expect((await call({}, null)).status).toBe(400);
    const answer = (status: number, error: object) =>
      server.use(
        http.post(`${V1}portal.patient.send_app_link`, () =>
          HttpResponse.json({ error }, { status }),
        ),
      );
    answer(422, {
      code: "VALIDATION_ERROR",
      message: "x",
      fields: {
        patient_agreed: "The patient said no to WhatsApp messages in the app.",
      },
    });
    const refused = await (await call({})).json();
    expect(refused.error.details.fields).toEqual({ patientAgreed: "declined" });
    expect(JSON.stringify(refused)).not.toContain("said no");
    answer(403, { code: "OUT_OF_SCOPE", message: "x" });
    expect((await call({})).status).toBe(403);
    answer(403, { code: "FORBIDDEN", message: "x" });
    expect((await call({})).status).toBe(403);
  });
});

describe("ADM-015 app account and consent routes", () => {
  it("TC-ADM-015-10 account and consent are read through the ERP; a missing consent is not_accepted (404); out of scope is 404", async () => {
    server.use(
      http.get(`${V1}portal.patient.app_account`, () =>
        HttpResponse.json({
          data: {
            id: "FXO-1",
            status: "invited",
            joined: "clinic_link_sent",
            mobile: "9876543210",
            whatsapp: true,
            reminders: null,
            signed_up_at: null,
            last_active_at: null,
            app_link_sent_at: "2026-12-14T08:15:00.000Z",
            can_send_link: true,
            consent: null,
          },
        }),
      ),
      http.get(`${V1}portal.patient.accepted_consent`, () =>
        HttpResponse.json(
          { error: { code: "NOT_FOUND", message: "x" } },
          { status: 404 },
        ),
      ),
    );
    const ctx = { params: Promise.resolve({ id: "FXO-1" }) };
    const acct = await import("@/app/api/patients/[id]/app-account/route");
    const consent = await import("@/app/api/patients/[id]/consent/route");
    const a = (await acct.GET(
      new Request("https://p.test/x"),
      ctx,
    )) as Response;
    expect((await a.json()).data.linkSentAt).toBe("2026-12-14T08:15:00.000Z");
    const c = (await consent.GET(
      new Request("https://p.test/x"),
      ctx,
    )) as Response;
    expect(c.status).toBe(404);
    expect((await c.json()).error.code).toBe("not_accepted");
    server.use(
      http.get(`${V1}portal.patient.app_account`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect(
      ((await acct.GET(new Request("https://p.test/x"), ctx)) as Response)
        .status,
    ).toBe(404);
  });
});

describe("ADM-020 assessment route", () => {
  it("TC-ADM-020-13 joins the questions and the record; out of scope is 404", async () => {
    server.use(
      http.get(`${V1}portal.assessment.questions`, () =>
        HttpResponse.json({
          data: {
            version: 1,
            sections: [
              {
                number: 1,
                name: "About you",
                domain: "Body",
                questions: [],
                labs: [],
              },
            ],
          },
        }),
      ),
      http.get(`${V1}portal.assessment.get`, () =>
        HttpResponse.json({
          data: {
            patient: "FXO-1",
            patient_name: "Rohan",
            status: "Pending clinic",
            sections_done: 5,
            sex: null,
            answers: {},
            answers_modified: null,
            complete: {},
            badges: {},
            labs: {},
            score: null,
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/patients/[id]/assessment/route");
    const ctx = { params: Promise.resolve({ id: "FXO-1" }) };
    const res = (await GET(new Request("https://p.test/x"), ctx)) as Response;
    const data = (await res.json()).data;
    expect(data.status).toBe("PENDING_CLINIC");
    expect(data.sections[0].name).toBe("About you");
    server.use(
      http.get(`${V1}portal.assessment.get`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect(
      ((await GET(new Request("https://p.test/x"), ctx)) as Response).status,
    ).toBe(404);
  });
});

describe("ADM-021 assessment save route", () => {
  it("TC-ADM-021-11 sends answers, token and sex; field messages become codes; a stale token is 409; out of scope is 404", async () => {
    let sent: Record<string, unknown> = {};
    const record = {
      patient: "FXO-1",
      patient_name: "Rohan",
      status: "Awaiting patient",
      sections_done: 0,
      sex: "Male",
      answers: {},
      answers_modified: "tok-2",
      complete: {},
      badges: {},
      labs: {},
      score: null,
      changed_sections: [1],
    };
    server.use(
      http.post(`${V1}portal.assessment.save`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ data: record });
      }),
    );
    const { POST } = await import("@/app/api/patients/[id]/assessment/route");
    const ctx = { params: Promise.resolve({ id: "FXO-1" }) };
    const call = (body: unknown) =>
      POST(
        new Request("https://p.test/x", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
        ctx,
      ) as Promise<Response>;
    const ok = await call({
      answers: { weight: 80 },
      sex: "Male",
      expectedModified: "tok-1",
    });
    expect((await ok.json()).data.changedSections).toEqual([1]);
    expect(sent).toEqual({
      patient: "FXO-1",
      answers: { weight: 80 },
      expected_modified: "tok-1",
      sex: "Male",
    });
    const answer = (status: number, error: object) =>
      server.use(
        http.post(`${V1}portal.assessment.save`, () =>
          HttpResponse.json({ error }, { status }),
        ),
      );
    answer(422, {
      code: "VALIDATION_ERROR",
      message: "x",
      fields: {
        weight: "Enter a number from 30 to 300 kg.",
        conditions: "This option is only for female patients.",
      },
    });
    const bad = await (
      await call({ answers: {}, expectedModified: null })
    ).json();
    expect(bad.error.details.fields).toEqual({
      weight: "range",
      conditions: "female_only",
    });
    expect(JSON.stringify(bad)).not.toContain("300 kg");
    answer(409, { code: "CONFLICT", message: "x" });
    const stale = await call({ answers: {}, expectedModified: "old" });
    expect(stale.status).toBe(409);
    expect((await stale.json()).error.code).toBe("conflict");
    answer(403, { code: "OUT_OF_SCOPE", message: "x" });
    expect((await call({ answers: {}, expectedModified: null })).status).toBe(
      404,
    );
    expect((await call({ nonsense: 1 })).status).toBe(422);
  });
});

describe("ADM-024 labs in the assessment save", () => {
  it("TC-ADM-024-07 labs and the measured-on day go to the ERP; its lab field messages become codes", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(`${V1}portal.assessment.save`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          data: {
            patient: "FXO-1",
            patient_name: "R",
            status: "Pending clinic",
            sections_done: 5,
            sex: null,
            answers: {},
            answers_modified: "t",
            complete: {},
            badges: {},
            labs: {},
            score: null,
            changed_sections: [7],
          },
        });
      }),
    );
    const { POST } = await import("@/app/api/patients/[id]/assessment/route");
    const ctx = { params: Promise.resolve({ id: "FXO-1" }) };
    const call = (body: unknown) =>
      POST(
        new Request("https://p.test/x", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
        ctx,
      ) as Promise<Response>;
    await call({
      answers: {},
      labs: { hba1c: 6.1, old: null },
      labsMeasuredOn: "2026-12-01",
      expectedModified: "t",
    });
    expect(sent).toMatchObject({
      labs: { hba1c: 6.1, old: null },
      labs_measured_on: "2026-12-01",
    });
    await call({ answers: {}, labs: {}, expectedModified: "t" });
    expect(sent.labs).toBeUndefined();
    server.use(
      http.post(`${V1}portal.assessment.save`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "x",
              fields: {
                labs_measured_on:
                  "The date can't be before the patient was born.",
                ghost: "This lab test isn't set up. Ask your Business Admin.",
                old: "This lab test is no longer used.",
                glucose: "Enter a number, zero or higher.",
              },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const bad = await (
      await call({ answers: {}, labs: { glucose: "x" }, expectedModified: "t" })
    ).json();
    expect(bad.error.details.fields).toEqual({
      labs_measured_on: "before_birth",
      ghost: "not_set_up",
      old: "inactive",
      glucose: "number",
    });
  });
});

describe("Submit for the patient route", () => {
  it("TC-ADM-026-13 sends the token with the idempotency key and maps the ERP refusals to codes", async () => {
    let sent: { body: Record<string, unknown>; key: string | null } = {
      body: {},
      key: null,
    };
    server.use(
      http.post(`${V1}portal.assessment.submit`, async ({ request }) => {
        sent = {
          body: (await request.json()) as Record<string, unknown>,
          key: request.headers.get("Idempotency-Key"),
        };
        return HttpResponse.json({
          data: {
            patient: "FXO-1",
            patient_name: "R",
            status: "Pending clinic",
            sections_done: 5,
            sex: null,
            answers: {},
            answers_modified: "t",
            complete: {},
            badges: {},
            labs: {},
            score: null,
          },
        });
      }),
    );
    const { POST } =
      await import("@/app/api/patients/[id]/assessment/submit/route");
    const ctx = { params: Promise.resolve({ id: "FXO-1" }) };
    const call = (key: string | null) =>
      POST(
        new Request("https://p.test/x", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...(key ? { "Idempotency-Key": key } : {}),
          },
          body: JSON.stringify({ expectedModified: "t" }),
        }),
        ctx,
      ) as Promise<Response>;
    expect((await call(null)).status).toBe(400);
    expect((await call("k-1")).status).toBe(200);
    expect(sent).toEqual({
      body: { patient: "FXO-1", expected_modified: "t" },
      key: "k-1",
    });
    server.use(
      http.post(`${V1}portal.assessment.submit`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "x",
              fields: { submit: "This assessment is already submitted." },
            },
          },
          { status: 422 },
        ),
      ),
    );
    expect((await (await call("k-2")).json()).error.details.fields).toEqual({
      submit: "already_submitted",
    });
  });
});

describe("ADM-029/030 personal details routes", () => {
  const ctx = { params: Promise.resolve({ id: "FXO-1" }) };
  const erp = (over: object = {}) => ({
    patient: "FXO-1",
    first_name: "Meera",
    middle_name: null,
    last_name: "Shah",
    gender: "Female",
    mobile: "+919876543210",
    email: null,
    date_of_birth: "1990-03-05",
    modified: "m1",
    full_name: "Meera Shah",
    photo: null,
    last_changed: {
      by: null,
      by_patient: true,
      on: "2026-12-10T08:00:00.000Z",
    },
    ...over,
  });

  it("TC-ADM-029-06 reads the details; an out-of-scope patient is the same 404 as an unknown one", async () => {
    server.use(
      http.get(`${V1}portal.patient.details`, () =>
        HttpResponse.json({ data: erp() }),
      ),
    );
    const { GET } = await import("@/app/api/patients/[id]/details/route");
    const ok = await GET(new Request("https://p.test/x"), ctx);
    expect((await ok.json()).data).toMatchObject({
      firstName: "Meera",
      middleName: "",
      modified: "m1",
    });
    server.use(
      http.get(`${V1}portal.patient.details`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await GET(new Request("https://p.test/x"), ctx)).status).toBe(404);
  });

  it("TC-ADM-030-09 sends only the changed fields with the token and maps the ERP's field messages to codes", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(`${V1}portal.patient.update_details`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ data: erp({ first_name: "Meera Devi" }) });
      }),
    );
    const { POST } = await import("@/app/api/patients/[id]/details/route");
    const call = (body: unknown) =>
      POST(
        new Request("https://p.test/x", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
        ctx,
      ) as Promise<Response>;
    expect(
      (await call({ firstName: "Meera Devi", expectedModified: "m1" })).status,
    ).toBe(200);
    expect(sent).toEqual({
      patient: "FXO-1",
      first_name: "Meera Devi",
      expected_modified: "m1",
    });
    server.use(
      http.post(`${V1}portal.patient.update_details`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "x",
              fields: {
                date_of_birth: "Patients must be 18 or older.",
                email: "Enter a valid email.",
              },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const bad = await (
      await call({ dateOfBirth: "2015-01-01", expectedModified: "m1" })
    ).json();
    expect(bad.error.details.fields).toEqual({
      dateOfBirth: "dob_young",
      email: "invalid",
    });
  });

  it("TC-ADM-030-10 the mobile change goes to change_mobile and a taken number becomes a code", async () => {
    server.use(
      http.post(`${V1}portal.patient.change_mobile`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "x",
              fields: {
                mobile:
                  "A patient with this mobile number already exists. Open their record from Patients instead.",
              },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const { POST } =
      await import("@/app/api/patients/[id]/details/mobile/route");
    const res = await POST(
      new Request("https://p.test/x", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mobile: "9123456780", expectedModified: "m1" }),
      }),
      ctx,
    );
    expect((await res.json()).error.details.fields).toEqual({
      mobile: "mobile_taken",
    });
  });
});

describe("ADM-032 health route", () => {
  const ctx = { params: Promise.resolve({ id: "FXO-1" }) };
  const rd = (value: number) => ({
    added_by: "clinic",
    measured_on: "2026-12-10",
    unit: "kg",
    value,
  });
  it("TC-ADM-032-08 reads the five measurements and sends each kind to its own ERP method", async () => {
    server.use(
      http.get(`${V1}portal.health.summary`, () =>
        HttpResponse.json({
          data: {
            items: [
              {
                kind: "weight",
                unit: "kg",
                latest: rd(80),
                recent: [rd(80)],
                trend: null,
                check_at_next_visit: null,
              },
            ],
          },
        }),
      ),
    );
    const { GET, POST } = await import("@/app/api/patients/[id]/health/route");
    const got = await (await GET(new Request("https://p.test/x"), ctx)).json();
    expect(got.data.items[0]).toMatchObject({
      kind: "weight",
      recent: [{ value: 80, by: "clinic" }],
    });
    const sent: Record<string, Record<string, unknown>> = {};
    for (const method of ["record", "record_body_comp"])
      server.use(
        http.post(`${V1}portal.health.${method}`, async ({ request }) => {
          sent[method] = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({
            data: { care_team_told: false, item: {} },
          });
        }),
      );
    const call = (body: unknown, key: string | null = "k1") =>
      POST(
        new Request("https://p.test/x", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...(key ? { "Idempotency-Key": key } : {}),
          },
          body: JSON.stringify(body),
        }),
        ctx,
      );
    expect((await call({ kind: "weight", value: 72.4 })).status).toBe(200);
    expect((await call({ kind: "body_fat", value: 30 })).status).toBe(200);
    expect(sent.record).toEqual({
      kind: "weight",
      patient: "FXO-1",
      value: 72.4,
    });
    expect(sent.record_body_comp).toEqual({
      kind: "body_fat",
      patient: "FXO-1",
      value: 30,
    });
    expect((await call({ kind: "weight", value: 400 })).status).toBe(422);
    expect((await call({ kind: "weight", value: 72 }, null)).status).toBe(400);
  });
});

describe("ADM-033 wellbeing history route", () => {
  const ctx = { params: Promise.resolve({ id: "FXO-1" }) };
  it("TC-ADM-033-05 reads the logs; no capability is the ERP's 403 and out of scope is a 404", async () => {
    server.use(
      http.get(`${V1}portal.wellbeing.history`, () =>
        HttpResponse.json({
          data: {
            logs: [
              {
                date: "2026-12-10",
                mood: "Okay",
                mood_group: "neutral",
                hunger: "Increased",
                side_effects: [],
                other: null,
                side_effects_text: "—",
              },
            ],
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/patients/[id]/wellbeing/route");
    const ok = await (await GET(new Request("https://p.test/x"), ctx)).json();
    expect(ok.data.logs).toEqual([
      {
        date: "2026-12-10",
        mood: "Okay",
        hunger: "Increased",
        sideEffects: "—",
      },
    ]);
    server.use(
      http.get(`${V1}portal.wellbeing.history`, () =>
        HttpResponse.json(
          { error: { code: "FORBIDDEN", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await GET(new Request("https://p.test/x"), ctx)).status).toBe(403);
    server.use(
      http.get(`${V1}portal.wellbeing.history`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await GET(new Request("https://p.test/x"), ctx)).status).toBe(404);
  });
});

describe("ADM-076/077 packages route", () => {
  const erpPkg = (over: object = {}) => ({
    id: "FXP-00001",
    package_name: "Basic package",
    months: 3,
    active: true,
    can_edit: true,
    clinics: [{ id: "T1", name: "Fixobese Surat" }],
    other_clinics: 0,
    services: [
      {
        service: "endocrinologist",
        label: "Endocrinologist",
        sessions: 2,
        free_trials: 1,
      },
    ],
    modified: "m1",
    updated: "2026-12-10T10:00:00Z",
    ...over,
  });
  it("TC-ADM-077-07 lists the packages with the builder options; a save sends the ERP's field names; a stale token is 409 and a foreign clinic 403", async () => {
    server.use(
      http.get(`${V1}portal.packages.packages`, () =>
        HttpResponse.json({ data: { count: 1, packages: [erpPkg()] } }),
      ),
      http.get(`${V1}portal.packages.package_options`, () =>
        HttpResponse.json({
          data: {
            clinics: [
              {
                id: "T1",
                name: "Fixobese Surat",
                is_live: true,
                services: ["endocrinologist"],
              },
            ],
            services: [
              {
                service: "endocrinologist",
                label: "Endocrinologist",
                sessions: 0,
                free_trials: 0,
              },
            ],
          },
        }),
      ),
    );
    const { GET, POST } = await import("@/app/api/masters/packages/route");
    const got = await (await GET()).json();
    expect(got.data.rows[0]).toMatchObject({
      id: "FXP-00001",
      name: "Basic package",
      canEdit: true,
      services: [{ freeTrials: 1 }],
    });
    expect(got.data.options.clinics[0]).toMatchObject({
      id: "T1",
      services: ["endocrinologist"],
    });
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(`${V1}portal.packages.save_package`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ data: erpPkg() });
      }),
    );
    const call = (body: unknown) =>
      POST(
        new Request("https://p.test/x", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
      );
    const body = {
      id: "FXP-00001",
      modified: "m1",
      name: "Basic package",
      months: 3,
      clinics: ["T1"],
      active: true,
      services: [{ service: "endocrinologist", sessions: 2, freeTrials: 1 }],
    };
    expect((await call(body)).status).toBe(200);
    expect(sent).toEqual({
      id: "FXP-00001",
      modified: "m1",
      package_name: "Basic package",
      months: 3,
      clinics: ["T1"],
      active: true,
      services: [{ service: "endocrinologist", sessions: 2, free_trials: 1 }],
    });
    server.use(
      http.post(`${V1}portal.packages.save_package`, () =>
        HttpResponse.json(
          { error: { code: "CONFLICT", message: "x" } },
          { status: 409 },
        ),
      ),
    );
    expect((await call(body)).status).toBe(409);
    server.use(
      http.post(`${V1}portal.packages.save_package`, () =>
        HttpResponse.json(
          {
            error: {
              code: "OUT_OF_SCOPE",
              message: "Choose only clinics you manage.",
            },
          },
          { status: 403 },
        ),
      ),
    );
    expect((await call(body)).status).toBe(403);
    server.use(
      http.post(`${V1}portal.packages.save_package`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "x",
              fields: {
                package_name: "A package with this name already exists.",
              },
            },
          },
          { status: 422 },
        ),
      ),
    );
    expect((await (await call(body)).json()).error.fieldErrors).toEqual({
      name: ["A package with this name already exists."],
    });
  });
});

describe("ADM-128 food log route", () => {
  const ctx = { params: Promise.resolve({ id: "FXO-1" }) };
  const vals = { calories: 1240, protein: 60, carbs: 150, fat: 40, fibre: 18 };
  it("TC-ADM-128-07 reads the day and the week's dots; a bad date is 400; out of scope is 404", async () => {
    const asked: string[] = [];
    server.use(
      http.get(`${V1}portal.food_log.day`, ({ request }) => {
        asked.push(new URL(request.url).search);
        return HttpResponse.json({
          data: {
            date: "2026-12-16",
            totals: vals,
            targets: null,
            kcal_left: null,
            percent: null,
            chips: null,
            meals: [],
          },
        });
      }),
      http.get(`${V1}portal.food_log.logged_days`, ({ request }) => {
        asked.push(new URL(request.url).search);
        return HttpResponse.json({ data: { days: ["2026-12-14"] } });
      }),
    );
    const { GET } = await import("@/app/api/patients/[id]/food-log/route");
    const ok = await (
      await GET(new Request("https://p.test/x?date=2026-12-16"), ctx)
    ).json();
    expect(ok.data.day.totals.calories).toBe(1240);
    expect(ok.data.loggedDays).toEqual(["2026-12-14"]);
    expect(asked[0]).toContain("date=2026-12-16");
    expect(asked[1]).toContain("start=2026-12-14");
    expect(asked[1]).toContain("end=2026-12-20");
    expect(
      (await GET(new Request("https://p.test/x?date=nope"), ctx)).status,
    ).toBe(400);
    server.use(
      http.get(`${V1}portal.food_log.day`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await GET(new Request("https://p.test/x"), ctx)).status).toBe(404);
  });
});

describe("ADM-130 food log week route", () => {
  const ctx = { params: Promise.resolve({ id: "FXO-1" }) };
  it("TC-ADM-130-07 reads the week summary; out of scope is 404; a bad date is 400", async () => {
    const v = { calories: 1500, protein: 70, carbs: 160, fat: 50, fibre: 20 };
    server.use(
      http.get(`${V1}portal.food_log.week`, () =>
        HttpResponse.json({
          data: {
            days: [],
            days_logged: 5,
            averages: v,
            average_targets: null,
            meals_over_target: 3,
            logged_from_plan: "18 of 28 planned meals",
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/patients/[id]/food-log/week/route");
    const ok = await (
      await GET(new Request("https://p.test/x?date=2026-12-14"), ctx)
    ).json();
    expect(ok.data).toMatchObject({
      daysLogged: 5,
      mealsOverTarget: 3,
      loggedFromPlan: "18 of 28 planned meals",
      averageTargets: null,
    });
    expect(
      (await GET(new Request("https://p.test/x?date=zz"), ctx)).status,
    ).toBe(400);
    server.use(
      http.get(`${V1}portal.food_log.week`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await GET(new Request("https://p.test/x"), ctx)).status).toBe(404);
  });
});

describe("ADM-132 custom foods route", () => {
  const ctx = { params: Promise.resolve({ id: "FXO-1" }) };
  it("TC-ADM-132-06 reads the foods; out of scope is a 404; the route has no write handler", async () => {
    server.use(
      http.get(`${V1}portal.foods.custom_foods`, () =>
        HttpResponse.json({
          data: {
            custom_foods: [
              {
                id: "C1",
                food_name: "Khichdi",
                quantity: 1,
                measure: "bowl",
                calories: 350,
                protein: 12,
                carbs: 50,
                fat: 8,
                fibre: 5,
                flagged: false,
                times_used: 4,
                added_on: "2026-12-14T04:52:31.123Z",
              },
            ],
          },
        }),
      ),
    );
    const mod = await import("@/app/api/patients/[id]/custom-foods/route");
    const ok = await (
      await mod.GET(new Request("https://p.test/x"), ctx)
    ).json();
    expect(ok.data.foods[0]).toMatchObject({
      name: "Khichdi",
      timesUsed: 4,
      flagged: false,
    });
    expect(Object.keys(mod)).toEqual(["GET"]);
    server.use(
      http.get(`${V1}portal.foods.custom_foods`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await mod.GET(new Request("https://p.test/x"), ctx)).status).toBe(
      404,
    );
  });
});

describe("ADM-131 diet plan route", () => {
  const ctx = { params: Promise.resolve({ id: "FXO-1" }) };
  it("TC-ADM-131-06 reads the published plan, targets and versions; out of scope is 404; the route has no write handler", async () => {
    const vals = {
      calories: 1800,
      protein: 90,
      carbs: 200,
      fat: 60,
      fibre: 25,
    };
    server.use(
      http.get(`${V1}portal.diet_plans.plan`, () =>
        HttpResponse.json({
          data: {
            had_consult: true,
            draft: null,
            targets: vals,
            published: {
              id: "P1",
              version: 2,
              plan_name: null,
              start_date: "2026-12-10",
              published_at: "2026-12-09T08:00:00.000Z",
              published_by_name: "Dr Meera Shah",
              saved_at: "x",
              saved_by_name: null,
              status: "Published",
              same_every_day: true,
              days: [
                {
                  day: "all",
                  totals: vals,
                  warning: null,
                  meals: [
                    {
                      key: "breakfast",
                      meal_name: "Breakfast",
                      planned: 1,
                      target: 324,
                      time: "08:00",
                      items: [
                        {
                          row: "R1",
                          food_id: "F",
                          food_name: "Poha",
                          grams: 100,
                          quantity: 1,
                          measure: "plate",
                          calories: 280,
                          protein: 5,
                          carbs: 50,
                          fat: 5,
                          fibre: 2,
                          note: null,
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            versions: [
              {
                id: "V2",
                version: 2,
                live: true,
                plan_name: null,
                published_at: "2026-12-09T08:00:00.000Z",
                published_by_name: "Dr Meera Shah",
                start_date: "2026-12-10",
              },
            ],
          },
        }),
      ),
    );
    const mod = await import("@/app/api/patients/[id]/diet-plan/route");
    const ok = await (
      await mod.GET(new Request("https://p.test/x"), ctx)
    ).json();
    expect(ok.data.published).toMatchObject({
      version: 2,
      publishedBy: "Dr Meera Shah",
      sameEveryDay: true,
    });
    expect(ok.data.published.days[0].meals[0]).toMatchObject({
      time: "08:00",
      target: 324,
      items: [{ name: "Poha", calories: 280 }],
    });
    expect(ok.data.versions[0].live).toBe(true);
    expect(Object.keys(mod)).toEqual(["GET"]);
    server.use(
      http.get(`${V1}portal.diet_plans.plan`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await mod.GET(new Request("https://p.test/x"), ctx)).status).toBe(
      404,
    );
  });
});

describe("ADM-051 appointments route", () => {
  it("TC-ADM-051-09 sends tab, service, clinic and page to the ERP; a page size over 100 is cut; a bad service is 422", async () => {
    let asked = "";
    server.use(
      http.get(`${V1}portal.scheduling.appointments`, ({ request }) => {
        asked = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            tab: "past",
            counts: { upcoming: 1, today: 0, past: 2, cancelled: 0 },
            needing_outcome: 1,
            page: 2,
            page_size: 100,
            total: 2,
            rows: [],
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/appointments/route");
    const ok = await (
      await GET(
        new Request(
          "https://p.test/x?tab=past&service=dietitian&clinic=T1&page=2&pageSize=500",
        ),
      )
    ).json();
    expect(ok.data).toMatchObject({
      counts: { past: 2 },
      needingOutcome: 1,
      total: 2,
    });
    expect(asked).toContain("tab=past");
    expect(asked).toContain("service=dietitian");
    expect(asked).toContain("clinic=T1");
    expect(asked).toContain("page_size=100");
    expect(
      (await GET(new Request("https://p.test/x?service=psychic"))).status,
    ).toBe(422);
  });
});

describe("ADM-055/056 appointment detail and outcome routes", () => {
  const ctx = { params: Promise.resolve({ id: "HLC-APP-1" }) };
  const post = (body: unknown, key = "k1") =>
    new Request("https://p.test/x", {
      method: "POST",
      headers: { "content-type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify(body),
    });
  it("TC-ADM-055-10 reads a visit; out of scope is a 404", async () => {
    server.use(
      http.get(`${V1}portal.scheduling.appointment`, () =>
        HttpResponse.json({
          data: {
            appointment: "HLC-APP-1",
            patient: { id: "FXO-1", name: "A", mobile: "+91" },
            service: "Follow-up",
            practitioner: {
              id: "P",
              name: "Dr",
              role: "Endocrinologist",
              service: "endocrinologist",
            },
            starts_at: "2099-01-01T00:00:00.000Z",
            ends_at: null,
            minutes: 30,
            attend: {
              mode: "online",
              clinic: { id: "T", name: "S" },
              link: { provider: "zoom", url: null },
            },
            booked_by: "App",
            status: "Booked",
            patient_can_change: null,
            same_visit: null,
            cancelled: null,
            history: [],
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/appointments/[id]/route");
    const ok = await (await GET(new Request("https://p.test/x"), ctx)).json();
    expect(ok.data).toMatchObject({
      online: true,
      provider: "zoom",
      linkUrl: null,
      bookedBy: "App",
    });
    server.use(
      http.get(`${V1}portal.scheduling.appointment`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await GET(new Request("https://p.test/x"), ctx)).status).toBe(404);
  });
  it("TC-ADM-056-08 the outcome goes to the ERP with replaces and the key; refusals map to codes; a bad outcome is 400", async () => {
    let sent: Record<string, unknown> = {};
    let key: string | null = null;
    server.use(
      http.post(
        `${V1}portal.scheduling.record_outcome`,
        async ({ request }) => {
          sent = (await request.json()) as Record<string, unknown>;
          key = request.headers.get("Idempotency-Key");
          return HttpResponse.json({
            data: { appointment: "HLC-APP-1", status: "Didn't Attend" },
          });
        },
      ),
    );
    const { POST } = await import("@/app/api/appointments/[id]/outcome/route");
    expect(
      (
        await POST(
          post({ outcome: "Didn't Attend", replaces: "Completed" }, "abc"),
          ctx,
        )
      ).status,
    ).toBe(200);
    expect(sent).toEqual({
      appointment: "HLC-APP-1",
      outcome: "Didn't Attend",
      replaces: "Completed",
    });
    expect(key).toBe("abc");
    expect((await POST(post({ outcome: "Gone" }), ctx)).status).toBe(400);
    for (const [code, expected] of [
      ["VISIT_NOT_STARTED", "visit_not_started"],
      ["VISIT_NOT_OPEN", "visit_not_open"],
      ["OUTCOME_RECORDED", "outcome_recorded"],
    ] as const) {
      server.use(
        http.post(`${V1}portal.scheduling.record_outcome`, () =>
          HttpResponse.json(
            {
              error: {
                code,
                message: "raw text",
                details: { current: "Completed" },
              },
            },
            { status: 409 },
          ),
        ),
      );
      const res = await POST(post({ outcome: "Completed" }), ctx);
      const json = await res.json();
      expect(res.status).toBe(409);
      expect(json.error.code).toBe(expected);
      expect(JSON.stringify(json)).not.toContain("raw text");
    }
    server.use(
      http.post(`${V1}portal.scheduling.record_outcome`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await POST(post({ outcome: "Completed" }), ctx)).status).toBe(404);
  });
});

describe("ADM-064/065 move, cancel and free-time routes", () => {
  const ctx = { params: Promise.resolve({ id: "HLC-APP-1" }) };
  const post = (body: unknown, key = "k1") =>
    new Request("https://p.test/x", {
      method: "POST",
      headers: { "content-type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify(body),
    });
  it("TC-ADM-064-10 free days and times are asked with the visit's doctor, type and mode and mapped", async () => {
    let asked = "";
    server.use(
      http.get(`${V1}portal.scheduling.free_days`, ({ request }) => {
        asked = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            days: [{ date: "2099-12-16", free: true }],
            next_day: "2099-12-16",
          },
        });
      }),
      http.get(`${V1}portal.scheduling.free_slots`, () =>
        HttpResponse.json({
          data: {
            day: "2099-12-16",
            slots: [
              {
                starts_at: "2099-12-16T04:30:00.000Z",
                free: true,
                minutes: 30,
                online: false,
                spots_left: 1,
              },
            ],
          },
        }),
      ),
    );
    const days = await import("@/app/api/scheduling/free-days/route");
    const ok = await (
      await days.GET(
        new Request(
          "https://p.test/x?clinic=T1&practitioner=P1&type=Follow-up&mode=online&patient=FXO-1",
        ),
      )
    ).json();
    expect(ok.data).toEqual({
      days: [{ date: "2099-12-16", free: true }],
      nextDay: "2099-12-16",
    });
    expect(asked).toContain("appointment_type=Follow-up");
    expect(asked).toContain("mode=online");
    expect(
      (await days.GET(new Request("https://p.test/x?clinic=T1"))).status,
    ).toBe(422);
    const slots = await import("@/app/api/scheduling/free-slots/route");
    const s = await (
      await slots.GET(
        new Request(
          "https://p.test/x?clinic=T1&practitioner=P1&type=Follow-up&mode=in_person&day=2099-12-16",
        ),
      )
    ).json();
    expect(s.data.slots).toEqual([
      { startsAt: "2099-12-16T04:30:00.000Z", free: true, minutes: 30 },
    ]);
  });
  it("TC-ADM-064-11 move sends the time and key, reports a paired visit, and maps refusals", async () => {
    let sent: Record<string, unknown> = {};
    let key: string | null = null;
    server.use(
      http.post(`${V1}portal.scheduling.move`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        key = request.headers.get("Idempotency-Key");
        return HttpResponse.json({
          data: {
            appointment: "HLC-APP-1",
            status: "Moved",
            starts_at: "2099-12-16T04:30:00.000Z",
            was_at: "x",
            by: "Clinic",
            reason: null,
            paired: { status: "Cancelled" },
            rebooked: { appointment: "N" },
          },
        });
      }),
    );
    const { POST } = await import("@/app/api/appointments/[id]/move/route");
    const ok = await (
      await POST(post({ startsAt: "2099-12-16T04:30:00.000Z" }, "mk"), ctx)
    ).json();
    expect(sent).toEqual({
      appointment: "HLC-APP-1",
      starts_at: "2099-12-16T04:30:00.000Z",
    });
    expect(key).toBe("mk");
    expect(ok.data).toEqual({
      startsAt: "2099-12-16T04:30:00.000Z",
      pairedCancelled: true,
      rebooked: true,
    });
    expect((await POST(post({ startsAt: "tomorrow" }), ctx)).status).toBe(400);
    for (const [code, expected] of [
      ["SLOT_TAKEN", "slot_taken"],
      ["NO_NUTRITIONIST", "no_nutritionist"],
      ["NO_DIETITIAN", "no_dietitian"],
      ["VISIT_NOT_OPEN", "visit_not_open"],
      ["NO_VISITS_LEFT", "no_visits_left"],
      ["PACKAGE_COMPLETED", "package_completed"],
      ["PAIR_REQUIRED", "pair_required"],
    ] as const) {
      server.use(
        http.post(`${V1}portal.scheduling.move`, () =>
          HttpResponse.json(
            { error: { code, message: "raw" } },
            { status: 409 },
          ),
        ),
      );
      const res = await POST(
        post({ startsAt: "2099-12-16T04:30:00.000Z" }),
        ctx,
      );
      expect(res.status).toBe(409);
      expect((await res.json()).error.code).toBe(expected);
    }
  });
  it("TC-ADM-065-07 cancel sends the optional reason and key; a repeat is visit_not_open; an unknown reason is 400; out of scope is 404", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(`${V1}portal.scheduling.cancel`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          data: { appointment: "HLC-APP-1", status: "Cancelled" },
        });
      }),
    );
    const { POST } = await import("@/app/api/appointments/[id]/cancel/route");
    expect((await POST(post({}), ctx)).status).toBe(200);
    expect(sent).toEqual({ appointment: "HLC-APP-1" });
    expect(
      (await POST(post({ reason: "Doctor unavailable" }), ctx)).status,
    ).toBe(200);
    expect(sent).toEqual({
      appointment: "HLC-APP-1",
      reason: "Doctor unavailable",
    });
    expect((await POST(post({ reason: "Because" }), ctx)).status).toBe(400);
    server.use(
      http.post(`${V1}portal.scheduling.cancel`, () =>
        HttpResponse.json(
          { error: { code: "VISIT_NOT_OPEN", message: "x" } },
          { status: 409 },
        ),
      ),
    );
    expect((await (await POST(post({}), ctx)).json()).error.code).toBe(
      "visit_not_open",
    );
    server.use(
      http.post(`${V1}portal.scheduling.cancel`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await POST(post({}), ctx)).status).toBe(404);
  });
});

describe("ADM-054 day view route", () => {
  it("TC-ADM-054-08 asks for the clinic and day, orders each column's visits by time, and an out-of-scope clinic is 404", async () => {
    let asked = "";
    server.use(
      http.get(`${V1}portal.scheduling.day_view`, ({ request }) => {
        asked = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            clinic: "T1",
            days: ["2099-12-15"],
            day: "2099-12-15",
            columns: [
              {
                practitioner: {
                  id: "P",
                  name: "Dr Rao",
                  role: "Endocrinologist",
                  service: "endocrinologist",
                },
                visits: [
                  {
                    appointment: "B",
                    starts_at: "2099-12-15T07:00:00.000Z",
                    minutes: 30,
                    patient: { id: "FXO-2", name: "B" },
                    mode: "in_person",
                    status: "Booked",
                    link_pending: false,
                  },
                  {
                    appointment: "A",
                    starts_at: "2099-12-15T05:00:00.000Z",
                    minutes: 30,
                    patient: { id: "FXO-1", name: "A" },
                    mode: "online",
                    status: "Booked",
                    link_pending: true,
                  },
                ],
              },
            ],
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/appointments/day-view/route");
    const ok = await (
      await GET(new Request("https://p.test/x?clinic=T1&day=2099-12-15"))
    ).json();
    expect(asked).toContain("clinic=T1");
    expect(asked).toContain("day=2099-12-15");
    expect(ok.data.columns[0].visits.map((v: { id: string }) => v.id)).toEqual([
      "A",
      "B",
    ]);
    expect((await GET(new Request("https://p.test/x?day=soon"))).status).toBe(
      422,
    );
    server.use(
      http.get(`${V1}portal.scheduling.day_view`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await GET(new Request("https://p.test/x?clinic=T9"))).status).toBe(
      404,
    );
  });
});

describe("ADM-072 / ADM-050 meeting-link and online-links routes", () => {
  const ctx = { params: Promise.resolve({ id: "HLC-APP-1" }) };
  const post = (body: unknown) =>
    new Request("https://p.test/x", {
      method: "POST",
      headers: { "content-type": "application/json", "Idempotency-Key": "lk" },
      body: JSON.stringify(body),
    });
  const visit = (
    id: string,
    mode: string,
    link: object | null,
    status = "Booked",
    at = "2099-12-15T05:30:00.000Z",
  ) => ({
    appointment: id,
    patient: { id: "FXO-1", name: "P" },
    service: "Consultation",
    practitioner: {
      id: "P",
      name: "Dr",
      role: "Endocrinologist",
      service: "endocrinologist",
    },
    starts_at: at,
    minutes: 30,
    attend: { mode, clinic: { id: "T1", name: "S" }, link },
    booked_by: "Clinic",
    status,
    patient_can_change: null,
    same_visit: null,
  });
  it("TC-ADM-072-10 online-links takes Needed from the ERP's links_needed list and Added from the open online visits with a link, orders by time and never returns a URL", async () => {
    let neededQuery = "";
    const addedQueries: string[] = [];
    server.use(
      http.get(`${V1}portal.scheduling.links_needed`, ({ request }) => {
        neededQuery = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            days: 30,
            page: 1,
            page_size: 100,
            total: 1,
            rows: [
              {
                appointment: "T-NOLINK",
                patient: { id: "FXO-1", name: "P" },
                practitioner: { id: "P", name: "Dr", role: "Endocrinologist" },
                clinic: { id: "T1", name: "S" },
                service: "Consultation",
                starts_at: "2099-12-15T03:00:00.000Z",
                minutes: 30,
              },
            ],
          },
        });
      }),
      http.get(`${V1}portal.scheduling.appointments`, ({ request }) => {
        const tab = new URL(request.url).searchParams.get("tab");
        addedQueries.push(new URL(request.url).search);
        // The ERP applies link=added: online visits with a link only.
        const rows =
          tab === "today"
            ? []
            : [
                visit("U-LINK", "online", {
                  url: "https://zoom.us/j/1",
                  provider: "zoom",
                }),
                visit(
                  "U-STARTED",
                  "online",
                  { provider: "zoom" },
                  "Awaiting Outcome",
                ),
              ];
        return HttpResponse.json({
          data: {
            counts: { upcoming: 3, today: 0, past: 0, cancelled: 0 },
            needing_outcome: 0,
            page: 1,
            page_size: 100,
            total: rows.length,
            rows,
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/appointments/online-links/route");
    const res = await GET(new Request("https://p.test/x"));
    const body = await res.json();
    expect(neededQuery).toContain("days=30");
    expect(addedQueries.length).toBeGreaterThan(0);
    expect(addedQueries.every((q) => q.includes("link=added"))).toBe(true);
    expect(body.data.needed.map((r: { id: string }) => r.id)).toEqual([
      "T-NOLINK",
    ]);
    expect(body.data.added.map((r: { id: string }) => r.id)).toEqual([
      "U-LINK",
    ]);
    expect(body.data.truncated).toBe(false);
    expect(JSON.stringify(body)).not.toContain("zoom.us/j");
  });
  it("TC-ADM-072-11 meeting-link sends the link and key, answers provider and changed, and maps refusals", async () => {
    let sent: Record<string, unknown> = {};
    let key: string | null = null;
    server.use(
      http.post(
        `${V1}portal.scheduling.set_meeting_link`,
        async ({ request }) => {
          sent = (await request.json()) as Record<string, unknown>;
          key = request.headers.get("Idempotency-Key");
          return HttpResponse.json({
            data: { appointment: "HLC-APP-1", provider: "zoom", changed: true },
          });
        },
      ),
    );
    const { POST } =
      await import("@/app/api/appointments/[id]/meeting-link/route");
    const ok = await (
      await POST(post({ link: "https://zoom.us/j/12345678901" }), ctx)
    ).json();
    expect(sent).toEqual({
      appointment: "HLC-APP-1",
      link: "https://zoom.us/j/12345678901",
    });
    expect(key).toBe("lk");
    expect(ok.data).toEqual({ provider: "zoom", changed: true });
    await POST(post({ link: null }), ctx);
    expect(sent.link).toBeNull();
    expect((await POST(post({ link: "" }), ctx)).status).toBe(422);
    for (const [code, expected, status] of [
      ["NOT_ONLINE", "not_online", 409],
      ["VISIT_NOT_OPEN", "visit_not_open", 409],
    ] as const) {
      server.use(
        http.post(`${V1}portal.scheduling.set_meeting_link`, () =>
          HttpResponse.json({ error: { code, message: "raw" } }, { status }),
        ),
      );
      const res = await POST(post({ link: "https://zoom.us/j/1" }), ctx);
      expect(res.status).toBe(409);
      expect((await res.json()).error.code).toBe(expected);
    }
    server.use(
      http.post(`${V1}portal.scheduling.set_meeting_link`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Only Google Meet and Zoom links can be used.",
              fields: { link: "Only Google Meet and Zoom links can be used." },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const bad = await POST(post({ link: "https://x.com/a" }), ctx);
    expect(bad.status).toBe(422);
    expect(JSON.stringify(await bad.json())).not.toContain("Only Google Meet");
  });
  it("TC-ADM-050-06 every domain refusal the ERP has maps to its own words, with no raw text", async () => {
    const { failScheduling } = await import("@/lib/scheduling-errors");
    const { V1Error } = await import("@/lib/erp/v1-client");
    for (const code of [
      "SLOT_TAKEN",
      "NO_NUTRITIONIST",
      "NO_DIETITIAN",
      "VISIT_NOT_OPEN",
      "VISIT_NOT_STARTED",
      "OUTCOME_RECORDED",
      "NOT_ONLINE",
      "NO_MEETING_LINK",
      "CALLBACK_NOT_OPEN",
    ]) {
      const res = failScheduling(
        new V1Error({
          code,
          status: 409,
          message: "raw text",
          details: { current: "Completed", status: "Done" },
        }),
      );
      const body = await res.json();
      expect(res.status).toBe(409);
      expect(body.error.code).toBe(code.toLowerCase());
      expect(JSON.stringify(body)).not.toContain("raw text");
    }
  });
});

describe("ADM-066/067/068 call-back routes", () => {
  const erp = (over: object = {}) => ({
    id: "FXCB-1",
    patient: null,
    name: "Asha",
    mobile: "+919876543210",
    clinic: "T1",
    help_with: null,
    best_time: "Evening",
    note: null,
    source: "WhatsApp",
    status: "New",
    booked_visit: null,
    calls: 0,
    received_at: "2099-12-15T05:30:00.000Z",
    last_sent_at: "2099-12-15T05:30:00.000Z",
    ...over,
  });
  const post = (body: unknown, key = "ck") =>
    new Request("https://p.test/x", {
      method: "POST",
      headers: { "content-type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify(body),
    });
  const ctx = { params: Promise.resolve({ id: "FXCB-1" }) };
  it("TC-ADM-066-07 the list asks with status, clinic and page, and maps the count of new ones", async () => {
    let asked = "";
    server.use(
      http.get(`${V1}portal.scheduling.callbacks_list`, ({ request }) => {
        asked = new URL(request.url).search;
        return HttpResponse.json({
          data: { items: [erp()], new: 3, page: 2, page_size: 25 },
        });
      }),
    );
    const { GET } = await import("@/app/api/callbacks/route");
    const body = await (
      await GET(
        new Request(
          "https://p.test/x?status=Called&clinic=T1&page=2&pageSize=25",
        ),
      )
    ).json();
    expect(asked).toContain("status=Called");
    expect(asked).toContain("clinic=T1");
    expect(asked).toContain("page=2");
    expect(body.data.newCount).toBe(3);
    expect(body.data.items[0]).toMatchObject({
      id: "FXCB-1",
      helpWith: null,
      bestTime: "Evening",
    });
    expect(
      (await GET(new Request("https://p.test/x?status=Weird"))).status,
    ).toBe(422);
    server.use(
      http.get(`${V1}portal.scheduling.callbacks_list`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await GET(new Request("https://p.test/x?clinic=T9"))).status).toBe(
      404,
    );
  });
  it("TC-ADM-067-08 add sends the ERP field names and key; bad input is refused before the ERP; ERP field errors become field names only", async () => {
    let sent: Record<string, unknown> = {};
    let key: string | null = null;
    server.use(
      http.post(`${V1}portal.scheduling.add_callback`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        key = request.headers.get("Idempotency-Key");
        return HttpResponse.json({ data: erp() });
      }),
    );
    const { POST } = await import("@/app/api/callbacks/route");
    const good = {
      clinic: "T1",
      name: "Asha Mehta",
      mobile: "9876543210",
      source: "WhatsApp",
    };
    expect((await POST(post(good))).status).toBe(200);
    expect(sent).toEqual({
      clinic: "T1",
      person_name: "Asha Mehta",
      mobile: "9876543210",
      source: "WhatsApp",
      help_with: null,
      best_time: null,
      note: null,
    });
    expect(key).toBe("ck");
    const bad = await POST(
      post({ ...good, mobile: "5123456789", source: "App call-back" }),
    );
    expect(bad.status).toBe(422);
    server.use(
      http.post(`${V1}portal.scheduling.add_callback`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Keep it to 300 characters.",
              fields: { note: "Keep it to 300 characters." },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const res = await POST(post(good));
    expect(res.status).toBe(422);
    const text = JSON.stringify(await res.json());
    expect(text).toContain("note");
    expect(text).not.toContain("Keep it to");
  });
  it("TC-ADM-068-09 details and log-call map the call log, send the exact outcome and key, and CALLBACK_NOT_OPEN keeps the status", async () => {
    server.use(
      http.get(`${V1}portal.scheduling.callback_details`, () =>
        HttpResponse.json({
          data: erp({
            call_log: [
              {
                called_at: "2099-12-15T06:00:00.000Z",
                called_by: "priya@x.example",
                outcome: "Asked to call later",
                note: "x",
              },
            ],
          }),
        }),
      ),
    );
    const detail = await import("@/app/api/callbacks/[id]/route");
    const d = await (
      await detail.GET(new Request("https://p.test/x"), ctx)
    ).json();
    expect(d.data.callLog).toEqual([
      {
        calledAt: "2099-12-15T06:00:00.000Z",
        outcome: "Asked to call later",
        note: "x",
      },
    ]);
    expect(JSON.stringify(d)).not.toContain("priya");
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(`${V1}portal.scheduling.log_call`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          data: erp({ status: "Called", calls: 1, call_log: [] }),
        });
      }),
    );
    const { POST } = await import("@/app/api/callbacks/[id]/log-call/route");
    const ok = await (
      await POST(
        post({ outcome: "Reached \u2014 booking the session", note: " hi " }),
        ctx,
      )
    ).json();
    expect(sent).toEqual({
      callback_id: "FXCB-1",
      outcome: "Reached \u2014 booking the session",
      note: "hi",
    });
    expect(ok.data.status).toBe("Called");
    expect(
      (await POST(post({ outcome: "Reached - booking the session" }), ctx))
        .status,
    ).toBe(422);
    server.use(
      http.post(`${V1}portal.scheduling.log_call`, () =>
        HttpResponse.json(
          {
            error: {
              code: "CALLBACK_NOT_OPEN",
              message: "x",
              details: { status: "Closed" },
            },
          },
          { status: 409 },
        ),
      ),
    );
    const closed = await POST(post({ outcome: "Not interested" }), ctx);
    expect(closed.status).toBe(409);
    expect((await closed.json()).error).toMatchObject({
      code: "callback_not_open",
      details: { status: "Closed" },
    });
  });
});

describe("ADM-111/113 records routes", () => {
  const erpDoc = (over: object = {}) => ({
    id: "D1",
    name: "Lab",
    category: "Reports",
    document_type: "Blood test",
    format: "Document",
    source: "app",
    uploaded_by: "x",
    uploaded_at: "2099-12-15T05:30:00.000Z",
    note: "n",
    size: 10,
    pages: null,
    new: true,
    seen: null,
    ...over,
  });
  const post = (body: unknown) =>
    new Request("https://p.test/x", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  const ctx = { params: Promise.resolve({ id: "FXO-1" }) };
  it("TC-ADM-111-08 the list asks with the patient and filters, maps tiles, refuses a bad range and an out-of-scope patient is 404", async () => {
    let asked = "";
    server.use(
      http.get(`${V1}portal.records.documents`, ({ request }) => {
        asked = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            documents: [erpDoc()],
            page: 1,
            page_size: 20,
            total: 1,
            tiles: { prescriptions: 1, reports: 2, new_from_patient: 3 },
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/patients/[id]/records/route");
    const body = await (
      await GET(
        new Request(
          "https://p.test/x?category=Reports&format=Image&uploadedBy=patient&search=%20lab%20&dateFrom=2099-01-01&dateTo=2099-02-01&pageSize=100",
        ),
        ctx,
      )
    ).json();
    for (const part of [
      "patient=FXO-1",
      "category=Reports",
      "format=Image",
      "uploaded_by=patient",
      "search=lab",
      "date_from=2099-01-01",
      "date_to=2099-02-01",
      "page_size=100",
    ])
      expect(asked).toContain(part);
    expect(body.data.tiles).toEqual({
      prescriptions: 1,
      reports: 2,
      bills: 0,
      newFromPatient: 3,
    });
    expect(body.data.rows[0]).toMatchObject({
      id: "D1",
      isNew: true,
      source: "app",
      seen: false,
    });
    expect(
      (
        await GET(
          new Request("https://p.test/x?dateFrom=2099-03-01&dateTo=2099-02-01"),
          ctx,
        )
      ).status,
    ).toBe(422);
    expect(
      (await GET(new Request("https://p.test/x?pageSize=50"), ctx)).status,
    ).toBe(422);
    server.use(
      http.get(`${V1}portal.records.documents`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await GET(new Request("https://p.test/x"), ctx)).status).toBe(404);
  });
  it("TC-ADM-113-10 open streams the bytes from this origin, hides the storage URL, view and download call different ERP methods, and refusals are 404", async () => {
    const calls: string[] = [];
    const link = {
      document: erpDoc(),
      file_name: "Lab.pdf",
      url: "https://files.test/key-123.pdf",
      url_expires_in: 300,
    };
    server.use(
      http.post(`${V1}portal.records.view`, () => {
        calls.push("view");
        return HttpResponse.json({ data: link });
      }),
      http.post(`${V1}portal.records.download`, () => {
        calls.push("download");
        return HttpResponse.json({ data: link });
      }),
      http.get(
        "https://files.test/key-123.pdf",
        () =>
          new HttpResponse("%PDF-1.4", {
            headers: { "content-type": "application/pdf" },
          }),
      ),
    );
    const { POST } = await import("@/app/api/records/[id]/open/route");
    const view = await POST(post({ mode: "view" }), ctx);
    expect(view.status).toBe(200);
    expect(await view.text()).toBe("%PDF-1.4");
    expect(view.headers.get("content-type")).toBe("application/pdf");
    expect(decodeURIComponent(view.headers.get("X-File-Name") ?? "")).toBe(
      "Lab.pdf",
    );
    expect(JSON.stringify([...view.headers])).not.toContain("files.test");
    await POST(post({ mode: "download" }), ctx);
    expect(calls).toEqual(["view", "download"]);
    expect((await POST(post({ mode: "peek" }), ctx)).status).toBe(400);
    server.use(
      http.post(`${V1}portal.records.view`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await POST(post({ mode: "view" }), ctx)).status).toBe(404);
    server.use(
      http.post(`${V1}portal.records.view`, () =>
        HttpResponse.json(
          { error: { code: "NOT_FOUND", message: "x" } },
          { status: 404 },
        ),
      ),
    );
    expect((await POST(post({ mode: "view" }), ctx)).status).toBe(404);
  });
});

describe("ADM-135 diet templates routes", () => {
  const erpT = (over: object = {}) => ({
    id: "T1",
    template: "Weight loss 1600",
    calories: 1600,
    protein: 90,
    carbohydrate: 180,
    fat: 50,
    fibre: 25,
    modified: "m",
    updated: "u",
    ...over,
  });
  const post = (body: unknown) =>
    new Request("https://p.test/x", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  const good = {
    name: "Weight loss 1600",
    calories: 1600,
    protein: 90,
    carbohydrate: 180,
    fat: 50,
    fibre: 25,
  };
  it("TC-ADM-135-08 the list maps template to name; save sends the ERP field names; out-of-range and fractions are refused before the ERP; ERP field errors map to the form", async () => {
    server.use(
      http.get(`${V1}portal.masters.diet_templates`, () =>
        HttpResponse.json({ data: { count: 1, diet_templates: [erpT()] } }),
      ),
    );
    const { GET, POST } =
      await import("@/app/api/masters/diet-templates/route");
    expect((await (await GET()).json()).data[0]).toMatchObject({
      id: "T1",
      name: "Weight loss 1600",
      calories: 1600,
    });
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(
        `${V1}portal.masters.save_diet_template`,
        async ({ request }) => {
          sent = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({ data: erpT() });
        },
      ),
    );
    expect(
      (await POST(post({ ...good, id: "T1", modified: "m" }))).status,
    ).toBe(200);
    expect(sent).toEqual({
      id: "T1",
      modified: "m",
      template: "Weight loss 1600",
      calories: 1600,
      protein: 90,
      carbohydrate: 180,
      fat: 50,
      fibre: 25,
    });
    expect((await POST(post({ ...good, calories: 799 }))).status).toBe(400);
    expect((await POST(post({ ...good, protein: 90.5 }))).status).toBe(400);
    server.use(
      http.post(`${V1}portal.masters.save_diet_template`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "x",
              fields: { template: "A record with this name already exists." },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const dup = await POST(post(good));
    expect(dup.status).toBe(422);
    expect((await dup.json()).error.fieldErrors.name).toBeTruthy();
    server.use(
      http.post(`${V1}portal.masters.save_diet_template`, () =>
        HttpResponse.json(
          { error: { code: "CONFLICT", message: "x" } },
          { status: 409 },
        ),
      ),
    );
    expect(
      (await POST(post({ ...good, id: "T1", modified: "old" }))).status,
    ).toBe(409);
  });
  it("TC-ADM-135-09 delete sends id and modified; a stale one is 409", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(
        `${V1}portal.masters.delete_diet_template`,
        async ({ request }) => {
          sent = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({ data: { id: "T1" } });
        },
      ),
    );
    const { POST } =
      await import("@/app/api/masters/diet-templates/delete/route");
    expect((await POST(post({ id: "T1", modified: "m" }))).status).toBe(200);
    expect(sent).toEqual({ id: "T1", modified: "m" });
    server.use(
      http.post(`${V1}portal.masters.delete_diet_template`, () =>
        HttpResponse.json(
          { error: { code: "CONFLICT", message: "x" } },
          { status: 409 },
        ),
      ),
    );
    expect((await POST(post({ id: "T1", modified: "old" }))).status).toBe(409);
  });
});

describe("ADM-070 and ADM-080 routes", () => {
  const get = (path: string) => new Request(`https://p.test${path}`);
  it("TC-ADM-080-04 the trainer route maps current and upcoming and reads the patient from the path", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.activity.trainer`, ({ request }) => {
        seen = new URL(request.url).searchParams.get("patient") ?? "";
        return HttpResponse.json({
          data: {
            current: {
              trainer: "S1",
              name: "Ravi Shah",
              clinic: "T1",
              effective_from: "2026-12-01",
              ended_on: null,
            },
            upcoming: null,
            history: [],
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/patients/[id]/trainer/route");
    const res = await GET(get("/x"), {
      params: Promise.resolve({ id: "FXO-1" }),
    });
    expect(seen).toBe("FXO-1");
    expect((await res.json()).data).toEqual({
      current: { id: "S1", name: "Ravi Shah", effectiveFrom: "2026-12-01" },
      upcoming: null,
    });
  });
  it("TC-ADM-080-05 an out-of-scope patient is a 404", async () => {
    server.use(
      http.get(`${V1}portal.activity.trainer`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    const { GET } = await import("@/app/api/patients/[id]/trainer/route");
    const res = await GET(get("/x"), {
      params: Promise.resolve({ id: "FXO-9" }),
    });
    expect(res.status).toBe(404);
  });
  it("TC-ADM-070-08 after-counselling maps rows, sends clinic and paging; out-of-scope is 404 and no booking right is 403", async () => {
    let q: URLSearchParams | null = null;
    server.use(
      http.get(`${V1}portal.scheduling.after_counselling`, ({ request }) => {
        q = new URL(request.url).searchParams;
        return HttpResponse.json({
          data: {
            items: [
              {
                patient: "FXO-1",
                name: "Asha",
                clinic: "T1",
                session_at: "2027-03-03T05:30:00.000Z",
                appointments_booked: false,
              },
            ],
            total: 30,
            page: 2,
            page_size: 20,
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/callbacks/after-counselling/route");
    const res = await GET(get("/x?clinic=T1&page=2&pageSize=20"));
    expect(q!.get("clinic")).toBe("T1");
    expect(q!.get("page")).toBe("2");
    expect(q!.get("page_size")).toBe("20");
    expect((await res.json()).data).toEqual({
      rows: [
        {
          patient: "FXO-1",
          name: "Asha",
          clinic: "T1",
          sessionAt: "2027-03-03T05:30:00.000Z",
          booked: false,
        },
      ],
      total: 30,
      page: 2,
    });
    server.use(
      http.get(`${V1}portal.scheduling.after_counselling`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await GET(get("/x?clinic=T9"))).status).toBe(404);
    server.use(
      http.get(`${V1}portal.scheduling.after_counselling`, () =>
        HttpResponse.json(
          { error: { code: "FORBIDDEN", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await GET(get("/x"))).status).toBe(403);
  });
});

describe("ADM-082 trainer assignment routes", () => {
  const ctx = { params: Promise.resolve({ id: "FXO-1" }) };
  const post = (body: unknown) =>
    new Request("https://p.test/x", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  it("TC-ADM-082-08 options map the ERP's trainers; assign sends keep_plan (true by default, false when asked) and maps the answer", async () => {
    server.use(
      http.get(`${V1}portal.activity.trainer_options`, () =>
        HttpResponse.json({
          data: { choices: [{ trainer: "S1", name: "Asha Rao" }] },
        }),
      ),
    );
    const options =
      await import("@/app/api/patients/[id]/trainer/options/route");
    expect(
      (await (await options.GET(new Request("https://p.test/x"), ctx)).json())
        .data,
    ).toEqual({ choices: [{ id: "S1", name: "Asha Rao" }] });
    let sent: Record<string, unknown> = {};
    const trainer = {
      trainer: "S1",
      name: "Asha Rao",
      clinic: "T1",
      effective_from: "2099-01-01",
      ended_on: null,
    };
    server.use(
      http.post(`${V1}portal.activity.assign_trainer`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          data: { assignment: "A1", current: null, upcoming: trainer },
        });
      }),
    );
    const assign = await import("@/app/api/patients/[id]/trainer/assign/route");
    const res = await assign.POST(
      post({ trainer: "S1", effectiveFrom: "2099-01-01" }),
      ctx,
    );
    expect(sent).toEqual({
      patient: "FXO-1",
      trainer: "S1",
      effective_from: "2099-01-01",
      keep_plan: true,
    });
    await assign.POST(
      post({ trainer: "S1", effectiveFrom: "2099-01-01", keepPlan: false }),
      ctx,
    );
    expect(sent.keep_plan).toBe(false);
    expect((await res.json()).data.upcoming).toEqual({
      id: "S1",
      name: "Asha Rao",
      effectiveFrom: "2099-01-01",
    });
    expect(
      (
        await assign.POST(
          post({ trainer: "S1", effectiveFrom: "tomorrow" }),
          ctx,
        )
      ).status,
    ).toBe(422);
  });
  it("TC-ADM-082-09 refused fields come back as field names only; out-of-scope is 404", async () => {
    const assign = await import("@/app/api/patients/[id]/trainer/assign/route");
    server.use(
      http.post(`${V1}portal.activity.assign_trainer`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message:
                "Asha Rao is already the patient's gym trainer from that date.",
              fields: { trainer: "x" },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const res = await assign.POST(
      post({ trainer: "S1", effectiveFrom: "2099-01-01" }),
      ctx,
    );
    expect(res.status).toBe(422);
    const text = JSON.stringify(await res.json());
    expect(text).toContain("trainer");
    expect(text).not.toContain("Asha Rao");
    server.use(
      http.post(`${V1}portal.activity.assign_trainer`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect(
      (
        await assign.POST(
          post({ trainer: "S1", effectiveFrom: "2099-01-01" }),
          ctx,
        )
      ).status,
    ).toBe(404);
  });
});
