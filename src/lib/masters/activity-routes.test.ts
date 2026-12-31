// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

const BASE = "https://erp.fixobese.test";
const V1 = `${BASE}/api/method/fixobese.api.v1.portal.activity_masters.`;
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

const post = (body: unknown) =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const erpExercise = {
  id: "Wall Sit",
  updated: "2026-12-15T11:10:36.728Z",
  modified: "2026-12-15T16:40:36.728370",
  exercise: "Wall Sit",
  body_part: "Legs",
  type: "Strength",
  tracking: "Duration",
  default_sets: null,
  default_reps: null,
  default_weight: null,
  default_duration: 2,
  equipment: null,
  description: null,
  video_url: null,
  shown_to_patients: false,
  active: true,
  added_by: "Super-admin",
};
const failure = (status: number, code: string, fields?: object) =>
  HttpResponse.json(
    { error: { code, message: "x", ...(fields ? { fields } : {}) } },
    { status },
  );

describe("activity masters routes (B19 to B21)", () => {
  it("TC-ADM-092-09 the exercises list is mapped with the options in one answer", async () => {
    server.use(
      http.get(`${V1}exercises`, () =>
        HttpResponse.json({ data: { exercises: [erpExercise], count: 1 } }),
      ),
      http.get(`${V1}exercise_options`, () =>
        HttpResponse.json({
          data: {
            body_parts: ["Arms", "Legs"],
            types: [],
            trackings: [],
            targets: {},
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/masters/exercises/route");
    const body = await (await GET()).json();
    expect(body.data.options).toEqual({ bodyParts: ["Arms", "Legs"] });
    expect(body.data.rows[0]).toMatchObject({
      id: "Wall Sit",
      name: "Wall Sit",
      bodyPart: "Legs",
      duration: 2,
      addedBy: "Super-admin",
      modified: "2026-12-15T16:40:36.728370",
    });
  });

  it("TC-ADM-093-09 a save sends the ERP's field names, adds with no id, and maps field errors to our field names; a stale token is 409", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(`${V1}save_exercise`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ data: erpExercise });
      }),
    );
    const { POST } = await import("@/app/api/masters/exercises/route");
    const input = {
      name: "Wall Sit",
      bodyPart: "Legs",
      type: "Strength",
      tracking: "Duration",
      sets: null,
      reps: null,
      weight: null,
      duration: 2,
      equipment: "",
      description: null,
      video: null,
      shown: null,
      active: true,
    };
    expect((await POST(post(input))).status).toBe(200);
    expect(sent).toEqual({
      exercise: "Wall Sit",
      body_part: "Legs",
      type: "Strength",
      tracking: "Duration",
      default_sets: null,
      default_reps: null,
      default_weight: null,
      default_duration: 2,
      equipment: null,
      description: null,
      video_url: null,
      shown_to_patients: null,
      active: true,
    });
    await POST(post({ ...input, id: "Wall Sit", modified: "m" }));
    expect(sent).toMatchObject({ id: "Wall Sit", modified: "m" });
    expect((await POST(post({ ...input, type: "Dance" }))).status).toBe(400);

    server.use(
      http.post(`${V1}save_exercise`, () =>
        failure(422, "VALIDATION_ERROR", {
          exercise: "A record with this name already exists.",
          default_sets: "Sets must be between 1 and 10.",
        }),
      ),
    );
    const bad = await POST(post(input));
    expect(bad.status).toBe(422);
    expect((await bad.json()).error.fieldErrors).toEqual({
      name: ["A record with this name already exists."],
      sets: ["Sets must be between 1 and 10."],
    });
    server.use(http.post(`${V1}save_exercise`, () => failure(409, "CONFLICT")));
    expect(
      (await POST(post({ ...input, id: "x", modified: "old" }))).status,
    ).toBe(409);
    server.use(
      http.post(`${V1}save_exercise`, () => failure(403, "FORBIDDEN")),
    );
    expect((await POST(post(input))).status).toBe(403);
  });

  it("TC-ADM-094-04 body parts: list with in-use flags, save, and the deactivation refusal lands on the Status field", async () => {
    server.use(
      http.get(`${V1}body_parts`, () =>
        HttpResponse.json({
          data: {
            count: 1,
            body_parts: [
              {
                id: "Legs",
                updated: "u",
                modified: "m",
                body_part: "Legs",
                active: true,
                in_use: true,
                used_by_active: true,
              },
            ],
          },
        }),
      ),
    );
    const { GET, POST } = await import("@/app/api/masters/body-parts/route");
    expect((await (await GET()).json()).data.rows[0]).toMatchObject({
      name: "Legs",
      usedByActive: true,
      active: true,
    });
    server.use(
      http.post(`${V1}save_body_part`, () =>
        failure(422, "VALIDATION_ERROR", {
          active:
            "Legs is used by an active exercise, so it can't be made inactive.",
        }),
      ),
    );
    const res = await POST(
      post({ id: "Legs", modified: "m", name: "Legs", active: false }),
    );
    expect(res.status).toBe(422);
    expect((await res.json()).error.fieldErrors.active).toHaveLength(1);
  });

  it("TC-ADM-095-03 workout focuses: list and save send order and active", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.get(`${V1}workout_focuses`, () =>
        HttpResponse.json({
          data: {
            count: 1,
            rest_day: "Rest day",
            workout_focuses: [
              {
                id: "Upper body",
                updated: "u",
                modified: "m",
                focus: "Upper body",
                order: 1,
                active: true,
              },
            ],
          },
        }),
      ),
      http.post(`${V1}save_workout_focus`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          data: {
            id: "Legs",
            updated: "u",
            modified: "m2",
            focus: "Legs",
            order: 2,
          },
        });
      }),
    );
    const { GET, POST } =
      await import("@/app/api/masters/workout-focuses/route");
    expect((await (await GET()).json()).data.rows[0]).toMatchObject({
      name: "Upper body",
      order: 1,
    });
    const saved = await POST(post({ name: "Legs", order: 2, active: true }));
    expect(sent).toEqual({ focus: "Legs", order: 2, active: true });
    expect((await saved.json()).data).toMatchObject({
      id: "Legs",
      order: 2,
      active: true,
    });
    expect(
      (await POST(post({ name: "Legs", order: 10000, active: true }))).status,
    ).toBe(400);
  });

  it("TC-ADM-096-08 settings: read, save the whole screen with the token, undo window is never sent, range error names the field", async () => {
    let sent: Record<string, unknown> = {};
    const stored = {
      default_plan_weeks: 4,
      ending_soon_days: 7,
      backdated_days: 2,
      personal_plan: true,
      inactivity_days: 5,
      undo_window: "Until the end of the same day",
      modified: "m1",
    };
    server.use(
      http.get(`${V1}activity_settings`, () =>
        HttpResponse.json({ data: stored }),
      ),
      http.post(`${V1}save_activity_settings`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ data: { ...stored, modified: "m2" } });
      }),
    );
    const { GET, POST } = await import("@/app/api/activity-settings/route");
    expect((await (await GET()).json()).data).toMatchObject({
      planWeeks: 4,
      undoWindow: "Until the end of the same day",
      modified: "m1",
    });
    const input = {
      planWeeks: 4,
      endingSoonDays: 7,
      backdatedDays: 2,
      personalPlan: true,
      inactivityDays: 5,
      modified: "m1",
    };
    expect((await POST(post(input))).status).toBe(200);
    expect(sent).toEqual({
      default_plan_weeks: 4,
      ending_soon_days: 7,
      backdated_days: 2,
      personal_plan: true,
      inactivity_days: 5,
      modified: "m1",
    });
    server.use(
      http.post(`${V1}save_activity_settings`, () =>
        failure(422, "VALIDATION_ERROR", {
          default_plan_weeks:
            "Default plan length must be between 1 and 12 weeks.",
        }),
      ),
    );
    expect(
      (await (await POST(post({ ...input, planWeeks: 13 }))).json()).error
        .fieldErrors,
    ).toHaveProperty("planWeeks");
    server.use(
      http.post(`${V1}save_activity_settings`, () => failure(403, "FORBIDDEN")),
    );
    expect((await POST(post(input))).status).toBe(403);
  });
});

describe("medicine slots route (C32)", () => {
  it("TC-ADM-106-06 maps the slots, sends no write, and passes a refusal on", async () => {
    const url = `${BASE}/api/method/fixobese.api.v1.portal.medicine_slots.slots`;
    server.use(
      http.get(url, () =>
        HttpResponse.json({
          data: {
            slots: [
              {
                slot: "Morning",
                from_time: "05:00",
                to_time: "11:59",
                meal: "breakfast",
                display_order: 1,
              },
            ],
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/masters/medicine-slots/route");
    expect((await (await GET()).json()).data.rows).toEqual([
      {
        id: "Morning",
        name: "Morning",
        from: "05:00",
        to: "11:59",
        meal: "breakfast",
        order: 1,
      },
    ]);
    server.use(http.get(url, () => failure(403, "FORBIDDEN")));
    expect((await GET()).status).toBe(403);
  });

  it("TC-ADM-109-05 maps the four medication settings, rejects a value outside the contract, and passes a refusal on", async () => {
    const url = `${BASE}/api/method/fixobese.api.v1.portal.medication_settings.medication_settings`;
    server.use(
      http.get(url, () =>
        HttpResponse.json({
          data: {
            next_dose_card: true,
            dose_change_notice: false,
            ending_soon_days: 7,
            show_finished_for: "All",
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/masters/medication-settings/route");
    expect((await (await GET()).json()).data).toEqual({
      nextDoseCard: true,
      doseChangeNotice: false,
      endingSoonDays: 7,
      showFinishedFor: "All",
    });
    server.use(
      http.get(url, () =>
        HttpResponse.json({
          data: {
            next_dose_card: true,
            dose_change_notice: true,
            ending_soon_days: 7,
            show_finished_for: "2 years",
          },
        }),
      ),
    );
    expect((await GET()).status).toBe(503);
    server.use(http.get(url, () => failure(403, "FORBIDDEN")));
    expect((await GET()).status).toBe(403);
  });
});
