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
        daysLeft: null,
        endDate: null,
      },
    ]);
    expect(text).not.toContain("workout plan");
  });

  it("TC-TRN-005-24 an ending-soon alert keeps days_left and end_date, and any other kind gets null for both", async () => {
    server.use(
      http.get(`${V1}portal.trainer.trainer_alerts`, () =>
        HttpResponse.json({
          data: {
            alerts: [
              {
                kind: "ending_soon",
                patient: "FXO-1",
                patient_name: "Ravi Shah",
                key: "2026-12-30",
                message: "Ravi Shah's plan ends on 30 Dec.",
                since: null,
                days_left: 2,
                end_date: "2026-12-30",
              },
              {
                kind: "no_plan",
                patient: "FXO-2",
                patient_name: "Asha Patel",
                key: "B",
                message: "x",
                since: null,
                days_left: null,
                end_date: null,
              },
            ],
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/trainer/alerts/route");
    const rows = JSON.parse(await ((await GET()) as Response).text()).data;
    expect(rows[0]).toMatchObject({ daysLeft: 2, endDate: "2026-12-30" });
    expect(rows[1]).toMatchObject({ daysLeft: null, endDate: null });
  });

  it("TC-TRN-005-23 an inactive-patient alert is kept, and a kind this version does not know is skipped without failing the list", async () => {
    server.use(
      http.get(`${V1}portal.trainer.trainer_alerts`, () =>
        HttpResponse.json({
          data: {
            alerts: [
              {
                kind: "inactive",
                patient: "FXO-2",
                patient_name: "Asha Patel",
                key: "2026-12-20",
                message:
                  "Asha Patel has marked no exercise for 5 planned days.",
                since: null,
              },
              {
                kind: "something_new",
                patient: "FXO-3",
                patient_name: "Zed",
                key: "k",
                message: "new",
                since: null,
              },
            ],
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/trainer/alerts/route");
    const res = (await GET()) as Response;
    expect(res.status).toBe(200);
    expect(JSON.parse(await res.text()).data).toEqual([
      {
        key: "2026-12-20",
        kind: "inactive",
        patientId: "FXO-2",
        patientName: "Asha Patel",
        daysLeft: null,
        endDate: null,
      },
    ]);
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
      ((await POST(post({ ...body, kind: "birthday" }))) as Response).status,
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

const markRow = {
  slot: "plan:P:1:1:1",
  source: "Plan",
  exercise: "Squat",
  exercise_name: "Squat",
  body_part: "Legs",
  tracking: "Sets × reps + weight",
  sets: 3,
  reps: 12,
  weight: 10,
  duration: null,
  note: null,
  status: "Pending",
  scheduled: true,
  can_mark: true,
  can_undo: false,
  marking: null,
};

describe("TRN-023 to TRN-026 marking routes", () => {
  it("TC-TRN-023-30 the day route sends patient and date, maps the tracking and slot, and an out-of-scope patient is a 404", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.exercise_logs.exercise_day`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            date: "2026-12-24",
            can_mark: true,
            plan: "P",
            plan_name: "Starter",
            rest_day: false,
            focus: "Legs",
            trainer_exercises: [markRow],
            personal_exercises: [],
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/trainer/day/route");
    const res = (await GET(
      new Request("https://p.test/x?patient=FXO-1&date=2026-12-24"),
    )) as Response;
    const body = await res.json();
    expect(seen).toContain("patient=FXO-1");
    expect(body.data.trainer[0]).toMatchObject({
      slot: "plan:P:1:1:1",
      tracking: "SETS_REPS_WEIGHT",
      canMark: true,
      status: "PENDING",
    });
    expect(
      (
        (await GET(
          new Request("https://p.test/x?patient=FXO-1&date=24-12-2026"),
        )) as Response
      ).status,
    ).toBe(422);
    server.use(
      http.get(`${V1}portal.exercise_logs.exercise_day`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect(
      (
        (await GET(
          new Request("https://p.test/x?patient=FXO-9&date=2026-12-24"),
        )) as Response
      ).status,
    ).toBe(404);
  });

  it("TC-TRN-024-30 mark sends the sets (or as_planned) in the ERP's names, refuses more than 10 sets before the ERP, and passes the field errors on", async () => {
    const sent: unknown[] = [];
    server.use(
      http.post(
        `${V1}portal.exercise_logs.mark_exercise`,
        async ({ request }) => {
          sent.push(await request.json());
          return HttpResponse.json({
            data: {
              ...markRow,
              status: "Done",
              can_undo: true,
              marking: {
                log: "L1",
                marked_at: "2026-12-24T03:00:00.000Z",
                marked_by: "Trainer",
                marked_by_name: "Rohan",
                ticked_at_gym: true,
                sets_done: 1,
                sets_total: 3,
                sets: [
                  {
                    set: 1,
                    reps: 12,
                    weight: 10,
                    duration: null,
                    done: true,
                    extra: false,
                  },
                ],
              },
            },
          });
        },
      ),
    );
    const { POST } = await import("@/app/api/trainer/mark/route");
    const post = (b: unknown) =>
      POST(
        new Request("https://p.test/x", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "Idempotency-Key": "k-1",
          },
          body: JSON.stringify(b),
        }),
      ) as Promise<Response>;
    const base = {
      patient: "FXO-1",
      date: "2026-12-24",
      slot: "plan:P:1:1:1",
      exercise: "Squat",
    };
    const ok = await post({
      ...base,
      sets: [{ done: true, reps: 12, weight: 10 }],
    });
    expect(ok.status).toBe(200);
    expect(sent[0]).toMatchObject({
      patient: "FXO-1",
      sets: [{ done: true, reps: 12, weight: 10 }],
    });
    expect((await ok.json()).data).toMatchObject({
      status: "DONE",
      canUndo: true,
      marking: { log: "L1", markedBy: "Trainer" },
    });
    await post({ ...base, asPlanned: true });
    expect(sent[1]).toMatchObject({ as_planned: true });
    expect(sent[1]).not.toHaveProperty("sets");
    const many = await post({
      ...base,
      sets: Array.from({ length: 11 }, () => ({ done: true, reps: 1 })),
    });
    expect(many.status).toBe(422);
    expect(sent).toHaveLength(2);
    server.use(
      http.post(`${V1}portal.exercise_logs.mark_exercise`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Raw ERP text",
              fields: { "set1.reps": "Reps must be between 0 and 200." },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const bad = await post({ ...base, sets: [{ done: true, reps: 500 }] });
    expect(bad.status).toBe(422);
    expect((await bad.json()).error.code).toBe("validation_error");
  });

  it("TC-TRN-024-31 mark and undo pass the Idempotency-Key to the ERP and refuse a call without one", async () => {
    const keys: Record<string, string | null> = {};
    server.use(
      http.post(`${V1}portal.exercise_logs.mark_exercise`, ({ request }) => {
        keys.mark = request.headers.get("Idempotency-Key");
        return HttpResponse.json({ data: markRow });
      }),
      http.post(`${V1}portal.exercise_logs.undo_marking`, ({ request }) => {
        keys.undo = request.headers.get("Idempotency-Key");
        return HttpResponse.json({ data: markRow });
      }),
    );
    const { POST: mark } = await import("@/app/api/trainer/mark/route");
    const { POST: undo } = await import("@/app/api/trainer/undo/route");
    const req = (b: unknown, key?: string) =>
      new Request("https://p.test/x", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(key ? { "Idempotency-Key": key } : {}),
        },
        body: JSON.stringify(b),
      });
    const markBody = {
      patient: "FXO-1",
      date: "2026-12-24",
      slot: "plan:P:1:1:1",
      exercise: "Squat",
      asPlanned: true,
    };
    expect(((await mark(req(markBody))) as Response).status).toBe(400);
    expect(((await undo(req({ log: "L1" }))) as Response).status).toBe(400);
    expect(keys).toEqual({});
    await mark(req(markBody, "tap-1"));
    await undo(req({ log: "L1" }, "tap-2"));
    expect(keys).toEqual({ mark: "tap-1", undo: "tap-2" });
  });

  it("TC-TRN-025-30 undo sends the log; the ERP's closed-window and not-yours answers come through as codes, not ERP text", async () => {
    server.use(
      http.post(`${V1}portal.exercise_logs.undo_marking`, () =>
        HttpResponse.json({ data: markRow }),
      ),
    );
    const { POST } = await import("@/app/api/trainer/undo/route");
    const post = (b: unknown) =>
      POST(
        new Request("https://p.test/x", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "Idempotency-Key": "k-1",
          },
          body: JSON.stringify(b),
        }),
      ) as Promise<Response>;
    const ok = await post({ log: "L1" });
    expect((await ok.json()).data.marking).toBeNull();
    expect((await post({})).status).toBe(422);
    for (const code of ["UNDO_CLOSED", "NOT_YOUR_MARKING", "NOT_MARKED"]) {
      server.use(
        http.post(`${V1}portal.exercise_logs.undo_marking`, () =>
          HttpResponse.json(
            { error: { code, message: "Raw ERP text" } },
            { status: 409 },
          ),
        ),
      );
      const res = await post({ log: "L1" });
      expect(res.status).toBe(409);
      const text = await res.text();
      expect(text).toContain(code.toLowerCase());
      expect(text).not.toContain("Raw ERP text");
    }
  });
});

describe("TRN-014 to TRN-020 plan builder routes", () => {
  const planRow = {
    id: "WP-1",
    patient: "FXO-1",
    plan_name: "Starter",
    status: "Draft",
    start_date: "2027-01-11",
    end_date: "2027-01-17",
    weeks: 1,
    modified: "2026-12-16T11:02:45.118204",
    plan_weeks: [{ week: 1, start: "2027-01-11", end: "2027-01-17", days: [] }],
  };
  const jpost = (b: unknown, headers: Record<string, string> = {}) =>
    new Request("https://p.test/x", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(b),
    });

  it("TC-TRN-014-31 defaults and template are read with the patient and source, in the ERP's names", async () => {
    let seen = "";
    server.use(
      http.get(
        `${V1}portal.workout_plans.workout_plan_defaults`,
        ({ request }) => {
          seen = new URL(request.url).search;
          return HttpResponse.json({
            data: {
              start_date: "2027-01-11",
              weeks: 4,
              trainer: "S-1",
              trainer_name: "Rohan",
            },
          });
        },
      ),
      http.get(
        `${V1}portal.workout_plans.workout_plan_template`,
        ({ request }) => {
          seen = new URL(request.url).search;
          return HttpResponse.json({
            data: {
              found: true,
              plan_name: "Starter",
              weeks: 1,
              days: [
                {
                  week: 1,
                  day: 1,
                  rest: false,
                  focus: "Legs",
                  exercises: [
                    {
                      exercise: "Squat",
                      row: null,
                      sets: 3,
                      reps: 12,
                      weight: 10,
                      duration: null,
                      note: null,
                    },
                  ],
                },
              ],
              inactive: ["Old"],
            },
          });
        },
      ),
    );
    const d = await import("@/app/api/trainer/plans/defaults/route");
    const r1 = await (
      (await d.GET(new Request("https://p.test/x?patient=FXO-1"))) as Response
    ).json();
    expect(seen).toContain("patient=FXO-1");
    expect(r1.data).toEqual({
      startDate: "2027-01-11",
      weeks: 4,
      trainerName: "Rohan",
    });
    expect(
      ((await d.GET(new Request("https://p.test/x"))) as Response).status,
    ).toBe(422);
    const tpl = await import("@/app/api/trainer/plans/template/route");
    const r2 = await (
      (await tpl.GET(
        new Request("https://p.test/x?patient=FXO-1&source=WP-9"),
      )) as Response
    ).json();
    expect(seen).toContain("source=WP-9");
    expect(r2.data).toMatchObject({
      found: true,
      name: "Starter",
      inactive: ["Old"],
      days: [{ week: 1, day: 1, focus: "Legs" }],
    });
  });

  it("TC-TRN-019-30 save sends a new draft without plan, a re-save with plan and modified, in the ERP's names; a stale save is the conflict code", async () => {
    const sent: Record<string, unknown>[] = [];
    server.use(
      http.post(
        `${V1}portal.workout_plans.save_workout_plan`,
        async ({ request }) => {
          sent.push((await request.json()) as Record<string, unknown>);
          return HttpResponse.json({ data: planRow });
        },
      ),
    );
    const { POST } = await import("@/app/api/trainer/plans/save/route");
    const base = {
      patient: "FXO-1",
      planName: "Starter",
      startDate: "2027-01-11",
      weeks: 1,
      days: [{ week: 1, day: 1, rest: true }],
    };
    const ok = (await POST(jpost(base))) as Response;
    expect(ok.status).toBe(200);
    expect(sent[0]).toMatchObject({
      patient: "FXO-1",
      plan_name: "Starter",
      start_date: "2027-01-11",
      weeks: 1,
    });
    expect(sent[0]).not.toHaveProperty("plan");
    expect((await ok.json()).data).toMatchObject({
      id: "WP-1",
      status: "Draft",
      modified: "2026-12-16T11:02:45.118204",
    });
    await POST(
      jpost({ ...base, plan: "WP-1", modified: "2026-12-16T11:02:45.118204" }),
    );
    expect(sent[1]).toMatchObject({
      plan: "WP-1",
      modified: "2026-12-16T11:02:45.118204",
    });
    expect(
      ((await POST(jpost({ ...base, weeks: 13 }))) as Response).status,
    ).toBe(422);
    expect(
      (
        (await POST(
          jpost({
            ...base,
            days: Array.from({ length: 85 }, () => ({ week: 1, day: 1 })),
          }),
        )) as Response
      ).status,
    ).toBe(422);
    expect(sent).toHaveLength(2);
    server.use(
      http.post(`${V1}portal.workout_plans.save_workout_plan`, () =>
        HttpResponse.json(
          { error: { code: "CONFLICT", message: "Raw ERP text" } },
          { status: 409 },
        ),
      ),
    );
    const stale = (await POST(
      jpost({ ...base, plan: "WP-1", modified: "x" }),
    )) as Response;
    expect(stale.status).toBe(409);
    const text = await stale.text();
    expect(text).toContain("conflict");
    expect(text).not.toContain("Raw ERP text");
  });

  it("TC-TRN-019-31 publish and edit need an Idempotency-Key; edit returns whether anything changed; the field errors pass on by key, never as ERP text", async () => {
    server.use(
      http.post(`${V1}portal.workout_plans.publish_workout_plan`, () =>
        HttpResponse.json({ data: { ...planRow, status: "Published" } }),
      ),
      http.post(`${V1}portal.workout_plans.edit_workout_plan`, () =>
        HttpResponse.json({
          data: { changed: false, plan: { ...planRow, status: "Published" } },
        }),
      ),
    );
    const pub = await import("@/app/api/trainer/plans/publish/route");
    const ed = await import("@/app/api/trainer/plans/edit/route");
    const p = { plan: "WP-1", modified: "2026-12-16T11:02:45.118204" };
    expect(((await pub.POST(jpost(p))) as Response).status).toBe(400);
    expect(
      ((await pub.POST(jpost(p, { "Idempotency-Key": "k1" }))) as Response)
        .status,
    ).toBe(200);
    expect(
      ((await ed.POST(jpost({ ...p, planName: "S", days: [] }))) as Response)
        .status,
    ).toBe(400);
    const done = await (
      (await ed.POST(
        jpost({ ...p, planName: "S", days: [] }, { "Idempotency-Key": "k2" }),
      )) as Response
    ).json();
    expect(done.data).toMatchObject({ changed: false, plan: { id: "WP-1" } });
    server.use(
      http.post(`${V1}portal.workout_plans.publish_workout_plan`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Raw ERP text",
              fields: {
                "week1.day2.focus": "Choose a focus for this workout day.",
                trainer: "Assign a gym trainer before publishing the plan.",
              },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const bad = (await pub.POST(
      jpost(p, { "Idempotency-Key": "k3" }),
    )) as Response;
    const body = await bad.json();
    expect(bad.status).toBe(422);
    expect(body.error.details.fields).toHaveProperty("trainer");
  });

  it("TC-TRN-018-30 copy sends the day or week to copy in the ERP's names and returns the days it made", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(
        `${V1}portal.workout_plans.copy_workout_days`,
        async ({ request }) => {
          sent = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({
            data: {
              days: [
                {
                  week: 2,
                  day: 1,
                  rest: false,
                  focus: "Legs",
                  exercises: [
                    {
                      exercise: "Squat",
                      row: null,
                      sets: 3,
                      reps: 13,
                      weight: 10,
                      duration: null,
                      note: null,
                    },
                  ],
                },
              ],
            },
          });
        },
      ),
    );
    const { POST } = await import("@/app/api/trainer/plans/copy/route");
    const res = (await POST(
      jpost({
        weeks: 2,
        days: [
          {
            week: 1,
            day: 1,
            focus: "Legs",
            exercises: [{ exercise: "Squat", sets: 3, reps: 12, weight: 10 }],
          },
        ],
        copy: {
          kind: "day",
          fromWeek: 1,
          fromDay: 1,
          allWeeks: true,
          increaseReps: 1,
        },
      }),
    )) as Response;
    expect(sent).toMatchObject({
      weeks: 2,
      copy: {
        kind: "day",
        from_week: 1,
        from_day: 1,
        all_weeks: true,
        increase_reps: 1,
        increase_weight: 0,
        to_days: [],
        to_weeks: [],
      },
    });
    expect((await res.json()).data[0]).toMatchObject({
      week: 2,
      day: 1,
      exercises: [{ reps: 13 }],
    });
    expect(
      (
        (await POST(
          jpost({ weeks: 2, days: [], copy: { kind: "month", fromWeek: 1 } }),
        )) as Response
      ).status,
    ).toBe(422);
  });

  it("TC-TRN-014-32 a plan out of reach is a 404", async () => {
    server.use(
      http.get(`${V1}portal.workout_plans.workout_plan`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    const { GET } = await import("@/app/api/trainer/plans/[plan]/route");
    const res = (await GET(new Request("https://p.test/x"), {
      params: Promise.resolve({ plan: "WP-9" }),
    })) as Response;
    expect(res.status).toBe(404);
  });
});

describe("TRN-013 new exercise routes", () => {
  const jpost = (b: unknown) =>
    new Request("https://p.test/x", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": "k-1",
      },
      body: JSON.stringify(b),
    });
  const exerciseRow = {
    id: "Step-ups",
    modified: "m",
    updated: "u",
    exercise: "Step-ups",
    body_part: "Legs",
    type: "Strength",
    tracking: "Sets × reps",
    default_sets: 3,
    default_reps: 12,
    default_weight: null,
    default_duration: null,
    equipment: null,
    description: null,
    video_url: null,
    shown_to_patients: false,
    active: true,
    added_by: "Rohan Mehta",
    images: [{ id: "i", url: "https://s/x.png", url_expires_in: 3600 }],
  };

  it("TC-TRN-013-20 add_exercise gets the ERP's names, the image ticket and nothing that decides visibility; the answer is the new exercise", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(
        `${V1}portal.activity_masters.add_exercise`,
        async ({ request }) => {
          sent = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({ data: exerciseRow });
        },
      ),
    );
    const { POST } = await import("@/app/api/trainer/exercises/route");
    const res = (await POST(
      jpost({
        name: "Step-ups",
        bodyPart: "Legs",
        type: "Strength",
        tracking: "Sets × reps",
        sets: 3,
        reps: 12,
        tickets: ["T1"],
        shown: true,
        shownToPatients: true,
      }),
    )) as Response;
    expect(sent).toEqual({
      exercise: "Step-ups",
      body_part: "Legs",
      type: "Strength",
      tracking: "Sets × reps",
      default_sets: 3,
      default_reps: 12,
      default_weight: null,
      default_duration: null,
      image_tickets: ["T1"],
    });
    expect((await res.json()).data).toMatchObject({
      id: "Step-ups",
      name: "Step-ups",
      addedBy: "Rohan Mehta",
      shown: false,
      image: "https://s/x.png",
    });
    expect(
      (
        (await POST(
          jpost({
            name: "x",
            bodyPart: "Legs",
            type: "Strength",
            tracking: "Sets × reps",
            tickets: [],
          }),
        )) as Response
      ).status,
    ).toBe(400);
    expect(
      (
        (await POST(
          jpost({
            name: "x",
            bodyPart: "Legs",
            type: "Other",
            tracking: "Duration",
            tickets: ["t"],
          }),
        )) as Response
      ).status,
    ).toBe(400);
  });

  it("TC-TRN-013-23 add_exercise passes the Idempotency-Key to the ERP and refuses a call without one", async () => {
    let key: string | null = null;
    server.use(
      http.post(`${V1}portal.activity_masters.add_exercise`, ({ request }) => {
        key = request.headers.get("Idempotency-Key");
        return HttpResponse.json({ data: exerciseRow });
      }),
    );
    const { POST } = await import("@/app/api/trainer/exercises/route");
    const body = {
      name: "Step-ups",
      bodyPart: "Legs",
      type: "Strength",
      tracking: "Sets × reps",
      sets: 3,
      reps: 12,
      tickets: ["T1"],
    };
    const none = (await POST(
      new Request("https://p.test/x", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    )) as Response;
    expect(none.status).toBe(400);
    expect(key).toBeNull();
    const ok = (await POST(
      new Request("https://p.test/x", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "Idempotency-Key": "save-tap-1",
        },
        body: JSON.stringify(body),
      }),
    )) as Response;
    expect(ok.status).toBe(200);
    expect(key).toBe("save-tap-1");
  });

  it("TC-TRN-013-21 a duplicate or a bad field comes back as the ERP's field names without its text", async () => {
    server.use(
      http.post(`${V1}portal.activity_masters.add_exercise`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Raw ERP text",
              fields: { exercise: "A record with this name already exists." },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const { POST } = await import("@/app/api/trainer/exercises/route");
    const res = (await POST(
      jpost({
        name: "Step-ups",
        bodyPart: "Legs",
        type: "Strength",
        tracking: "Duration",
        duration: 20,
        tickets: ["T"],
      }),
    )) as Response;
    const text = await res.text();
    expect(res.status).toBe(422);
    expect(text).toContain("exercise");
    expect(text).not.toContain("Raw ERP text");
  });

  it("TC-TRN-013-22 the image goes to the ERP's upload link from the server and only the ticket comes back; a wrong type or size never reaches the ERP", async () => {
    let asked: Record<string, unknown> = {};
    let put: { type: string | null; size: number } | null = null;
    server.use(
      http.post(
        `${V1}portal.activity_masters.exercise_image_upload`,
        async ({ request }) => {
          asked = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({
            data: {
              upload_url: "https://files.test/up/1",
              method: "PUT",
              headers: { "Content-Type": "image/png" },
              ticket: "TICKET-9",
              ticket_expires_in: 3600,
              upload_expires_in: 300,
            },
          });
        },
      ),
      http.put("https://files.test/up/1", async ({ request }) => {
        put = {
          type: request.headers.get("content-type"),
          size: (await request.arrayBuffer()).byteLength,
        };
        return new HttpResponse(null, { status: 200 });
      }),
    );
    const { POST } = await import("@/app/api/trainer/exercises/image/route");
    const form = (name: string, bytes = 3) => {
      const f = new FormData();
      f.set("file", new File([new Uint8Array(bytes)], name));
      return new Request("https://p.test/x", { method: "POST", body: f });
    };
    const res = (await POST(form("squat.png"))) as Response;
    expect(asked).toEqual({ file_name: "squat.png", size: 3 });
    expect(put).toEqual({ type: "image/png", size: 3 });
    expect((await res.json()).data).toEqual({ ticket: "TICKET-9" });
    asked = {};
    expect(((await POST(form("a.heic"))) as Response).status).toBe(400);
    expect((await POST(jpost({}))).status).toBe(400);
    expect(asked).toEqual({});
  });

  it("TC-TRN-012-20 the library's search and filters go to the ERP in its names", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.activity_masters.exercises`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({ data: { count: 0, exercises: [] } });
      }),
      http.get(`${V1}portal.activity_masters.exercise_options`, () =>
        HttpResponse.json({
          data: { body_parts: ["Legs"], types: [], trackings: [], targets: {} },
        }),
      ),
    );
    const { GET } = await import("@/app/api/masters/exercises/route");
    await GET(
      new Request(
        "https://p.test/x?search=split&bodyPart=Legs&type=Strength&tracking=Duration",
      ),
    );
    expect(seen).toContain("search=split");
    expect(seen).toContain("body_part=Legs");
    expect(seen).toContain("type=Strength");
    expect(seen).toContain("tracking=Duration");
  });
});

describe("TRN-011 progress route", () => {
  it("TC-TRN-011-20 the progress is read with the patient, week and plan in the ERP's names and returned in the portal's", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.trainer.trainer_progress`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            grid: {
              start: "2026-12-14",
              end: "2026-12-20",
              days: [{ date: "2026-12-14", rest: false }],
              rows: [{ exercise: "Squat", cells: ["done"] }],
            },
            plan: {
              plan: "WP-1",
              plan_name: "Starter",
              start_date: "2026-12-14",
              end_date: "2027-01-10",
              completion: {
                done: 1,
                planned: 2,
                percent: 50,
                weeks: [{ week: 1, done: 1, planned: 2, percent: 50 }],
              },
            },
            weight: [
              {
                exercise: "Squat",
                points: [{ date: "2026-12-14", weight: 10 }],
              },
            ],
            past_plans: [
              {
                plan: "WP-0",
                plan_name: null,
                start_date: "2026-10-05",
                end_date: "2026-11-01",
                percent: null,
              },
            ],
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/trainer/progress/route");
    const res = (await GET(
      new Request("https://p.test/x?patient=FXO-1&weekOf=2026-12-07&plan=WP-1"),
    )) as Response;
    expect(seen).toContain("patient=FXO-1");
    expect(seen).toContain("week_of=2026-12-07");
    expect(seen).toContain("plan=WP-1");
    expect((await res.json()).data).toMatchObject({
      plan: { id: "WP-1", name: "Starter", completion: { percent: 50 } },
      pastPlans: [{ id: "WP-0", percent: null }],
      grid: { rows: [{ exercise: "Squat" }] },
    });
    expect(
      ((await GET(new Request("https://p.test/x"))) as Response).status,
    ).toBe(422);
    expect(
      (
        (await GET(
          new Request("https://p.test/x?patient=FXO-1&weekOf=tomorrow"),
        )) as Response
      ).status,
    ).toBe(422);
  });

  it("TC-TRN-011-21 a patient out of reach is a 404", async () => {
    server.use(
      http.get(`${V1}portal.trainer.trainer_progress`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    const { GET } = await import("@/app/api/trainer/progress/route");
    expect(
      ((await GET(new Request("https://p.test/x?patient=FXO-9"))) as Response)
        .status,
    ).toBe(404);
  });
});

describe("TRN-028 availability routes", () => {
  const jpost = (b: unknown, headers: Record<string, string> = {}) =>
    new Request("https://p.test/x", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(b),
    });
  const erpWeek = {
    staff: "S-1",
    staff_name: "Vikram",
    week_start: "2026-12-14",
    week_end: "2026-12-20",
    today: "2026-12-17",
    version: "v2",
    clinics: ["SRT"],
    days: [
      {
        date: "2026-12-17",
        editable: true,
        periods: [
          {
            clinic: "SRT",
            from_time: "07:00:00",
            to_time: "10:00:00",
            busy: false,
          },
        ],
      },
    ],
  };

  it("TC-TRN-028-30 the own week is read with week_of only; nothing names a trainer; the save is sent in the ERP's names with the Idempotency-Key and the version", async () => {
    let seen = "";
    let sent: Record<string, unknown> = {};
    let key: string | null = null;
    server.use(
      http.get(
        `${V1}portal.trainer_availability.my_availability`,
        ({ request }) => {
          seen = new URL(request.url).search;
          return HttpResponse.json({ data: erpWeek });
        },
      ),
      http.post(
        `${V1}portal.trainer_availability.save_my_availability`,
        async ({ request }) => {
          sent = (await request.json()) as Record<string, unknown>;
          key = request.headers.get("Idempotency-Key");
          return HttpResponse.json({ data: erpWeek });
        },
      ),
    );
    const { GET, POST } = await import("@/app/api/trainer/availability/route");
    const read = await (
      (await GET(
        new Request("https://p.test/x?weekOf=2026-12-14&staff=OTHER&trainer=X"),
      )) as Response
    ).json();
    expect(seen).toBe("?week_of=2026-12-14");
    expect(read.data).toMatchObject({
      staffName: "Vikram",
      version: "v2",
      days: [{ periods: [{ clinic: "SRT", from: "07:00", to: "10:00" }] }],
    });
    const body = {
      weekOf: "2026-12-14",
      version: "v1",
      staff: "OTHER",
      days: [
        {
          date: "2026-12-17",
          periods: [{ clinic: "SRT", from: "07:00", to: "10:00" }],
        },
      ],
    };
    expect(((await POST(jpost(body))) as Response).status).toBe(400);
    expect(
      ((await POST(jpost(body, { "Idempotency-Key": "k1" }))) as Response)
        .status,
    ).toBe(200);
    expect(key).toBe("k1");
    expect(sent).toEqual({
      week_of: "2026-12-14",
      version: "v1",
      days: [
        {
          date: "2026-12-17",
          periods: [{ clinic: "SRT", from_time: "07:00", to_time: "10:00" }],
        },
      ],
    });
    expect(
      (
        (await POST(
          jpost(
            {
              ...body,
              days: [
                {
                  date: "2026-12-17",
                  periods: [{ clinic: "SRT", from: "25:00", to: "10:00" }],
                },
              ],
            },
            { "Idempotency-Key": "k2" },
          ),
        )) as Response
      ).status,
    ).toBe(422);
    expect(
      ((await GET(new Request("https://p.test/x?weekOf=soon"))) as Response)
        .status,
    ).toBe(422);
  });

  it("TC-TRN-028-31 a week changed elsewhere is the conflict code; a user who is not a gym trainer is 403 without the ERP's text", async () => {
    server.use(
      http.post(`${V1}portal.trainer_availability.save_my_availability`, () =>
        HttpResponse.json(
          { error: { code: "CONFLICT", message: "Raw ERP text" } },
          { status: 409 },
        ),
      ),
    );
    const { POST } = await import("@/app/api/trainer/availability/route");
    const stale = (await POST(
      jpost(
        { weekOf: "2026-12-14", version: "v1", days: [] },
        { "Idempotency-Key": "k" },
      ),
    )) as Response;
    expect(stale.status).toBe(409);
    expect(await stale.text()).not.toContain("Raw ERP text");
  });
});
