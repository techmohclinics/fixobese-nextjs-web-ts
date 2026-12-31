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

const ctx = { params: Promise.resolve({ id: "FXO-1" }) };
const post = (body: unknown) =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const card = {
  id: "FXPP-1",
  package: "FXP-3",
  package_name: "Weight Loss 3 Months",
  months: 3,
  start_date: "2026-12-01",
  end_date: "2027-02-28",
  status: "Running",
  ends_in_days: 74,
  nutritionist_trial: false,
  trial_selectable: true,
  trial_unavailable: null,
  updated: "2026-12-01T05:12:40.118Z",
  modified: "2026-12-01T10:42:40.118203",
  usage: [
    {
      service: "endocrinologist",
      label: "Endocrinologist",
      trial: false,
      included: 3,
      used: 1,
      left: 2,
    },
    {
      service: "gym_trainer",
      label: "Gym trainer",
      trial: false,
      included: 0,
      used: 0,
      left: 0,
    },
    {
      service: "nutritionist",
      label: "Nutritionist",
      trial: true,
      included: 1,
      used: 0,
      left: 1,
    },
  ],
};
const view = (over: object = {}) => ({
  data: {
    today: "2026-12-16",
    actions: {
      can_assign: true,
      can_change_end_date: false,
      can_set_trial: true,
    },
    current: card,
    history: [card],
    offered: [
      {
        id: "FXP-3",
        package_name: "Weight Loss 3 Months",
        months: 3,
        services: [],
      },
    ],
    ...over,
  },
});
const refuse = (code: string, status: number, fields?: object) =>
  HttpResponse.json(
    { error: { code, message: "raw", ...(fields ? { fields } : {}) } },
    { status },
  );

describe("packages routes (B16 to B18)", () => {
  it("TC-ADM-031-08 the card is mapped: our names, rows with nothing included are left out, nothing cached", async () => {
    server.use(
      http.get(`${V1}portal.patient_packages.patient_package`, () =>
        HttpResponse.json(view()),
      ),
    );
    const { GET } = await import("@/app/api/patients/[id]/package/route");
    const res = await GET(new Request("https://p.test/x"), ctx);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const { data } = await res.json();
    expect(data.actions).toEqual({
      canAssign: true,
      canChangeEndDate: false,
      canSetTrial: true,
      canComplete: false,
      canUndo: false,
    });
    expect(data.current).toMatchObject({
      name: "Weight Loss 3 Months",
      endDate: "2027-02-28",
      endsInDays: 74,
      status: "Active",
      modified: "2026-12-01T10:42:40.118203",
    });
    expect(
      data.current.usage.map((u: { service: string; trial: boolean }) => [
        u.service,
        u.trial,
      ]),
    ).toEqual([
      ["endocrinologist", false],
      ["dietitian", true],
    ]);
    expect(data.offered).toEqual([
      { id: "FXP-3", name: "Weight Loss 3 Months", months: 3 },
    ]);
  });

  it("TC-ADM-031-09 a patient with no package is a card of null, and an out-of-scope patient is 404", async () => {
    server.use(
      http.get(`${V1}portal.patient_packages.patient_package`, () =>
        HttpResponse.json(view({ current: null, history: [] })),
      ),
    );
    const { GET } = await import("@/app/api/patients/[id]/package/route");
    expect(
      (await (await GET(new Request("https://p.test/x"), ctx)).json()).data
        .current,
    ).toBeNull();
    server.use(
      http.get(`${V1}portal.patient_packages.patient_package`, () =>
        refuse("OUT_OF_SCOPE", 403),
      ),
    );
    expect((await GET(new Request("https://p.test/x"), ctx)).status).toBe(404);
  });

  it("TC-ADM-078-08 assign sends package and start only, maps the answer, and names the refused fields without the ERP's text", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(
        `${V1}portal.patient_packages.assign_package`,
        async ({ request }) => {
          sent = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json(view());
        },
      ),
    );
    const { POST } =
      await import("@/app/api/patients/[id]/package/assign/route");
    const ok = await POST(
      post({
        packageId: "FXP-3",
        startDate: "2026-12-16",
        endDate: "2099-01-01",
      }),
      ctx,
    );
    expect(ok.status).toBe(200);
    expect(sent).toEqual({
      patient: "FXO-1",
      package: "FXP-3",
      start_date: "2026-12-16",
    });
    expect(
      (await POST(post({ packageId: "FXP-3", startDate: "soon" }), ctx)).status,
    ).toBe(422);
    server.use(
      http.post(`${V1}portal.patient_packages.assign_package`, () =>
        refuse("VALIDATION_ERROR", 422, {
          start_date:
            "The new package must start after the current one started (2026-12-01).",
        }),
      ),
    );
    const refused = await POST(
      post({ packageId: "FXP-3", startDate: "2026-12-01" }),
      ctx,
    );
    expect(refused.status).toBe(422);
    const body = await refused.json();
    expect(body.error.details).toEqual({ fields: ["start_date"] });
    expect(JSON.stringify(body)).not.toContain("must start after");
  });

  it("TC-ADM-078-09 the end-date preview asks the ERP and does not compute it", async () => {
    let query = "";
    server.use(
      http.get(
        `${V1}portal.patient_packages.package_end_date`,
        ({ request }) => {
          query = new URL(request.url).search;
          return HttpResponse.json({ data: { end_date: "2027-02-27" } });
        },
      ),
    );
    const { GET } =
      await import("@/app/api/patients/[id]/package/end-date/route");
    const res = await GET(
      new Request("https://p.test/x?packageId=FXP-3&startDate=2027-01-31"),
      ctx,
    );
    expect((await res.json()).data).toEqual({ endDate: "2027-02-27" });
    expect(query).toContain("patient=FXO-1");
    expect(query).toContain("package=FXP-3");
    expect(query).toContain("start_date=2027-01-31");
    expect(
      (await GET(new Request("https://p.test/x?packageId=FXP-3"), ctx)).status,
    ).toBe(422);
  });

  it("TC-ADM-031-10 change end date sends expected_modified; a stale card is 409 conflict; a refused date names end_date", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(
        `${V1}portal.patient_packages.change_package_end_date`,
        async ({ request }) => {
          sent = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json(view());
        },
      ),
    );
    const { POST } =
      await import("@/app/api/patients/[id]/package/end-date/route");
    const body = {
      endDate: "2027-03-31",
      expectedModified: "2026-12-01T10:42:40.118203",
    };
    expect((await POST(post(body), ctx)).status).toBe(200);
    expect(sent).toEqual({
      patient: "FXO-1",
      end_date: "2027-03-31",
      expected_modified: "2026-12-01T10:42:40.118203",
    });
    expect((await POST(post({ endDate: "2027-03-31" }), ctx)).status).toBe(422);
    server.use(
      http.post(`${V1}portal.patient_packages.change_package_end_date`, () =>
        refuse("CONFLICT", 409),
      ),
    );
    const stale = await POST(post(body), ctx);
    expect(stale.status).toBe(409);
    expect((await stale.json()).error.code).toBe("conflict");
    server.use(
      http.post(`${V1}portal.patient_packages.change_package_end_date`, () =>
        refuse("VALIDATION_ERROR", 422, { end_date: "x" }),
      ),
    );
    expect((await (await POST(post(body), ctx)).json()).error.details).toEqual({
      fields: ["end_date"],
    });
  });

  it("TC-ADM-031-11 without package.change_end_date the ERP's 403 is passed on", async () => {
    server.use(
      http.post(`${V1}portal.patient_packages.change_package_end_date`, () =>
        refuse("FORBIDDEN", 403),
      ),
    );
    const { POST } =
      await import("@/app/api/patients/[id]/package/end-date/route");
    const res = await POST(
      post({ endDate: "2027-03-31", expectedModified: "m" }),
      ctx,
    );
    expect(res.status).toBe(403);
  });

  it("TC-END-012-20 the trial switch sends the wanted state; a non-boolean is refused before the ERP", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(
        `${V1}portal.patient_packages.set_dietitian_trial`,
        async ({ request }) => {
          sent = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json(view());
        },
      ),
    );
    const { POST } =
      await import("@/app/api/patients/[id]/package/trial/route");
    expect((await POST(post({ selected: true }), ctx)).status).toBe(200);
    expect(sent).toEqual({ patient: "FXO-1", selected: true });
    expect((await POST(post({ selected: "yes" }), ctx)).status).toBe(422);
  });
});

describe("ERP 'Dietitian' rename and package completion (guide v6)", () => {
  it("TC-ADM-031-40 the card reads the new names (dietitian_trial, status Active or Completed with who and when) and still reads the old ones; the old service key becomes dietitian", async () => {
    const answer = (c: object) =>
      server.use(
        http.get(`${V1}portal.patient_packages.patient_package`, () =>
          HttpResponse.json(view({ current: c })),
        ),
      );
    const { GET } = await import("@/app/api/patients/[id]/package/route");
    const read = async () =>
      (await (await GET(new Request("https://p.test/x"), ctx)).json()).data
        .current;
    const { nutritionist_trial: _drop, ...rest } = card;
    void _drop;
    answer({ ...rest, status: "Active", dietitian_trial: true });
    expect(await read()).toMatchObject({
      status: "Active",
      dietitianTrial: true,
    });
    answer({
      ...rest,
      status: "Completed",
      ends_in_days: null,
      completed_at: "2027-02-10T05:30:00.000Z",
      completed_by_name: "Meera Shah",
      dietitian_trial: false,
      nutritionist_trial: true,
    });
    const done = await read();
    expect(done).toMatchObject({
      status: "Completed",
      completedAt: "2027-02-10T05:30:00.000Z",
      completedByName: "Meera Shah",
      dietitianTrial: false,
    });
    expect(done.usage.map((u: { service: string }) => u.service)).toEqual([
      "endocrinologist",
      "dietitian",
    ]);
    // The names before decision 0135 are still understood.
    answer({ ...card, status: "Ended" });
    expect((await read()).status).toBe("Completed");
    answer({ ...card, status: "Running" });
    expect((await read()).status).toBe("Active");
  });

  it("TC-ADM-058-12 tiles read with_dietitian (and with_nutritionist when it is the only one); the dietitian tile arrives under either service key; a completed package is its own reason", async () => {
    const tile = (service: string, over: object = {}) => ({
      service,
      label: service,
      included: true,
      left: 1,
      total: 1,
      trial: false,
      subtitle: null,
      enabled: true,
      reason: null,
      action: "book",
      ...over,
    });
    server.use(
      http.get(`${V1}portal.scheduling.package_tiles`, () =>
        HttpResponse.json({
          data: {
            package: { name: "Gold", state: "running", ended: false },
            tiles: [
              tile("endocrinologist", { with_dietitian: true }),
              tile("nutritionist", {
                enabled: false,
                reason: "Package completed — assign a new package first",
                with_nutritionist: true,
              }),
            ],
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/appointments/package-tiles/route");
    const { data } = await (
      await GET(new Request("https://p.test/x?patient=FXO-1"))
    ).json();
    expect(data.tiles[0]).toMatchObject({
      service: "endocrinologist",
      withDietitian: true,
    });
    expect(data.tiles[1]).toMatchObject({
      service: "dietitian",
      reason: "completed",
      withDietitian: true,
    });
  });
});

describe("package completion routes (guide v6, decision 0135)", () => {
  it("TC-ADM-031-41 complete and undo-completion send patient and expected_modified with the Idempotency-Key, refuse a call without a key or a modified token, and the actions map can_complete and can_undo", async () => {
    const seen: Record<string, { body: unknown; key: string | null }> = {};
    for (const ep of ["mark_package_completed", "undo_package_completion"])
      server.use(
        http.post(`${V1}portal.patient_packages.${ep}`, async ({ request }) => {
          seen[ep] = {
            body: await request.json(),
            key: request.headers.get("Idempotency-Key"),
          };
          const v = view();
          return HttpResponse.json({
            data: {
              ...v.data,
              actions: {
                ...v.data.actions,
                can_complete: true,
                can_undo: false,
              },
            },
          });
        }),
      );
    const call = (key: string | null, b: unknown) =>
      new Request("https://p.test/x", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(key ? { "Idempotency-Key": key } : {}),
        },
        body: JSON.stringify(b),
      });
    const complete =
      await import("@/app/api/patients/[id]/package/complete/route");
    const undo =
      await import("@/app/api/patients/[id]/package/undo-completion/route");
    expect(
      (await complete.POST(call(null, { expectedModified: "m" }), ctx)).status,
    ).toBe(400);
    expect((await complete.POST(call("k-1", {}), ctx)).status).toBe(422);
    const res = await complete.POST(
      call("k-1", { expectedModified: "m1" }),
      ctx,
    );
    expect(res.status).toBe(200);
    expect((await res.json()).data.actions).toMatchObject({
      canComplete: true,
      canUndo: false,
    });
    await undo.POST(call("k-2", { expectedModified: "m2" }), ctx);
    expect(seen.mark_package_completed).toEqual({
      body: { patient: "FXO-1", expected_modified: "m1" },
      key: "k-1",
    });
    expect(seen.undo_package_completion).toEqual({
      body: { patient: "FXO-1", expected_modified: "m2" },
      key: "k-2",
    });
  });
});

describe("'Dietitian' step 2 (guide v7)", () => {
  it("TC-ADM-058-13 the new answers (service dietitian, pair endocrinologist_dietitian) and the old ones (nutritionist, endocrinologist_nutritionist) read the same", async () => {
    const tile = (service: string, over: object = {}) => ({
      service,
      label: service,
      included: true,
      left: 1,
      total: 1,
      trial: false,
      subtitle: null,
      enabled: true,
      reason: null,
      action: "book",
      ...over,
    });
    const read = async (a: string, b: string) => {
      server.use(
        http.get(`${V1}portal.scheduling.package_tiles`, () =>
          HttpResponse.json({
            data: {
              package: { name: "Gold", state: "running", ended: false },
              tiles: [tile(a), tile(b)],
            },
          }),
        ),
      );
      const { GET } =
        await import("@/app/api/appointments/package-tiles/route");
      return (
        await (await GET(new Request("https://p.test/x?patient=FXO-1"))).json()
      ).data.tiles.map((t: { service: string }) => t.service);
    };
    expect(await read("dietitian", "endocrinologist_dietitian")).toEqual([
      "dietitian",
      "endocrinologist_dietitian",
    ]);
    expect(await read("nutritionist", "endocrinologist_nutritionist")).toEqual([
      "dietitian",
      "endocrinologist_dietitian",
    ]);
  });
});

describe("ADM-058 package tiles route", () => {
  it("TC-ADM-058-10 the tiles are mapped without the ERP's texts, the reason becomes a code, and a missing patient is 422", async () => {
    let query = "";
    server.use(
      http.get(`${V1}portal.scheduling.package_tiles`, ({ request }) => {
        query = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            package: {
              id: "FXPP-1",
              name: "Weight Loss 3 Months",
              state: "ended",
              ended: true,
            },
            tiles: [
              {
                service: "endocrinologist",
                label: "Endocrinologist",
                included: true,
                left: 0,
                total: 3,
                trial: false,
                subtitle: "0 of 3 visits left",
                enabled: false,
                reason: "No visits left — update the package first",
                action: "book",
                with_nutritionist: false,
              },
              {
                service: "gym_trainer",
                label: "Gym trainer",
                included: false,
                left: null,
                total: null,
                trial: false,
                subtitle: null,
                enabled: false,
                reason: "Not in this package",
                action: "open_gym_coaches",
                with_nutritionist: false,
              },
            ],
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/appointments/package-tiles/route");
    const res = await GET(new Request("https://p.test/x?patient=FXO-1"));
    expect(query).toContain("patient=FXO-1");
    const { data } = await res.json();
    expect(data.packageName).toBe("Weight Loss 3 Months");
    expect(data.ended).toBe(true);
    expect(data.tiles[0]).toMatchObject({
      service: "endocrinologist",
      left: 0,
      reason: "no_visits",
      enabled: false,
    });
    expect(data.tiles[1]).toMatchObject({
      reason: "not_included",
      opensTrainers: true,
    });
    expect(JSON.stringify(data)).not.toContain("update the package");
    expect((await GET(new Request("https://p.test/x"))).status).toBe(422);
  });

  it("TC-ADM-058-11 without appointment.book the ERP's 403 is passed on and an out-of-scope patient is 404", async () => {
    const { GET } = await import("@/app/api/appointments/package-tiles/route");
    server.use(
      http.get(`${V1}portal.scheduling.package_tiles`, () =>
        refuse("FORBIDDEN", 403),
      ),
    );
    expect(
      (await GET(new Request("https://p.test/x?patient=FXO-1"))).status,
    ).toBe(403);
    server.use(
      http.get(`${V1}portal.scheduling.package_tiles`, () =>
        refuse("OUT_OF_SCOPE", 403),
      ),
    );
    expect(
      (await GET(new Request("https://p.test/x?patient=FXO-1"))).status,
    ).toBe(404);
  });
});
