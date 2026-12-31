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
const ctx = <T extends object>(p: T) => ({ params: Promise.resolve(p) });
const denied = () =>
  HttpResponse.json(
    { error: { code: "OUT_OF_SCOPE", message: "x" } },
    { status: 403 },
  );

describe("workout plan routes (B21, B24)", () => {
  it("TC-ADM-084-09 plans, one plan and the personal plan are mapped; an out-of-scope patient or plan is 404", async () => {
    let asked = "";
    const summary = {
      id: "FXWP-1",
      plan_name: "Starter",
      status: "Published",
      start_date: "2026-12-14",
      end_date: "2027-01-10",
      weeks: 4,
      trainer: "S1",
      trainer_name: "Rohan",
      published_on: "2026-12-12T06:15:20.412Z",
      ended_on: null,
      end_reason: null,
      modified: "m",
    };
    server.use(
      http.get(`${V1}workout_plans.workout_plans`, ({ request }) => {
        asked = new URL(request.url).search;
        return HttpResponse.json({ data: { plans: [summary] } });
      }),
      http.get(`${V1}workout_plans.workout_plan`, () =>
        HttpResponse.json({
          data: {
            ...summary,
            patient: "P1",
            created_by: "Rohan",
            edited_by: null,
            plan_weeks: [
              {
                week: 1,
                start: "2026-12-14",
                end: "2026-12-20",
                days: [
                  {
                    day: 1,
                    date: "2026-12-14",
                    weekday: "Monday",
                    focus: "Legs",
                    rest: false,
                    summary: "x",
                    exercises: [
                      {
                        exercise: "Squat",
                        exercise_name: "Squat",
                        body_part: "Legs",
                        tracking: "Sets × reps",
                        sets: 3,
                        reps: 10,
                        weight: null,
                        duration: null,
                        note: null,
                      },
                    ],
                  },
                ],
              },
            ],
          },
        }),
      ),
      http.get(`${V1}personal_plan.personal_plan`, () =>
        HttpResponse.json({
          data: {
            patient: "P1",
            enabled: true,
            exercises: [
              {
                id: "E1",
                modified: "m",
                exercise: "Walk",
                exercise_name: "Walk",
                body_part: null,
                tracking: "Duration",
                days: [1],
                day_names: ["Monday"],
                sets: null,
                reps: null,
                weight: null,
                duration: 30,
                note: null,
                added_on: "a",
                changed_on: "c",
              },
            ],
            removed: [],
          },
        }),
      ),
    );
    const plans = await import("@/app/api/patients/[id]/workout-plans/route");
    const one = await import("@/app/api/workout-plans/[plan]/route");
    const personal =
      await import("@/app/api/patients/[id]/personal-plan/route");
    const list = await (
      await plans.GET(new Request("https://p.test/x"), ctx({ id: "P1" }))
    ).json();
    expect(asked).toContain("patient=P1");
    expect(list.data.plans[0]).toMatchObject({
      id: "FXWP-1",
      name: "Starter",
      status: "Published",
      trainer: "Rohan",
    });
    const plan = await (
      await one.GET(new Request("https://p.test/x"), ctx({ plan: "FXWP-1" }))
    ).json();
    expect(plan.data.weekList[0].days[0]).toMatchObject({
      weekday: "Monday",
      focus: "Legs",
    });
    expect(plan.data.weekList[0].days[0].exercises[0]).toMatchObject({
      name: "Squat",
      sets: 3,
      reps: 10,
    });
    const pp = await (
      await personal.GET(new Request("https://p.test/x"), ctx({ id: "P1" }))
    ).json();
    expect(pp.data.exercises[0]).toMatchObject({
      name: "Walk",
      dayNames: ["Monday"],
      duration: 30,
    });
    server.use(
      http.get(`${V1}workout_plans.workout_plans`, denied),
      http.get(`${V1}workout_plans.workout_plan`, denied),
      http.get(`${V1}personal_plan.personal_plan`, denied),
    );
    expect(
      (await plans.GET(new Request("https://p.test/x"), ctx({ id: "P9" })))
        .status,
    ).toBe(404);
    expect(
      (await one.GET(new Request("https://p.test/x"), ctx({ plan: "X" })))
        .status,
    ).toBe(404);
    expect(
      (await personal.GET(new Request("https://p.test/x"), ctx({ id: "P9" })))
        .status,
    ).toBe(404);
  });
});

describe("notifications card route (B33)", () => {
  it("TC-ADM-034-04 passes on only the notifications card; a null card stays null; out of scope is 404", async () => {
    const url = `${V1}profile_settings.profile_settings`;
    const base = {
      patient: "P1",
      personal: { can_edit: false },
      package: {},
      health: {},
      wellbeing: null,
      requests: null,
    };
    server.use(
      http.get(url, () =>
        HttpResponse.json({
          data: {
            ...base,
            notifications: {
              push_on: false,
              research_consent: null,
              choices: [
                {
                  category: "meds",
                  group: "Reminders",
                  label: "Medicine reminders",
                  on: true,
                },
              ],
            },
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/patients/[id]/notifications/route");
    const body = await (
      await GET(new Request("https://p.test/x"), ctx({ id: "P1" }))
    ).json();
    expect(body.data).toEqual({
      card: {
        pushOn: false,
        researchConsent: null,
        choices: [
          {
            category: "meds",
            group: "Reminders",
            label: "Medicine reminders",
            on: true,
          },
        ],
      },
    });
    expect(JSON.stringify(body)).not.toContain("personal");
    server.use(
      http.get(url, () =>
        HttpResponse.json({ data: { ...base, notifications: null } }),
      ),
    );
    expect(
      (
        await (
          await GET(new Request("https://p.test/x"), ctx({ id: "P1" }))
        ).json()
      ).data,
    ).toEqual({ card: null });
    server.use(http.get(url, denied));
    expect(
      (await GET(new Request("https://p.test/x"), ctx({ id: "P9" }))).status,
    ).toBe(404);
  });
});
