// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

const BASE = "https://erp.fixobese.test";
const V1 = `${BASE}/api/method/fixobese.api.v1.portal.workout_plans.`;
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
const ctx = { params: Promise.resolve({ plan: "FXWP-1" }) };
const call = (body: unknown, key: string | null = "k1") =>
  new Request("http://x/api", {
    method: "POST",
    headers: key
      ? { "Idempotency-Key": key, "content-type": "application/json" }
      : {},
    body: JSON.stringify(body),
  });

describe("ADM-086 end and extend routes", () => {
  it("TC-ADM-086-07 end sends plan, modified and reason, the note only with Other, and the key", async () => {
    const seen: { body: Record<string, unknown>; key: string | null }[] = [];
    server.use(
      http.post(`${V1}end_workout_plan`, async ({ request }) => {
        seen.push({
          body: (await request.json()) as Record<string, unknown>,
          key: request.headers.get("Idempotency-Key"),
        });
        return HttpResponse.json({ data: {} });
      }),
    );
    const { POST } = await import("@/app/api/workout-plans/[plan]/end/route");
    expect(
      (
        await POST(
          call({ modified: "m", reason: "Medical advice", note: "ignored" }),
          ctx,
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await POST(
          call({ modified: "m", reason: "Other", note: "  Moved   abroad " }),
          ctx,
        )
      ).status,
    ).toBe(200);
    expect(seen[0].body).toEqual({
      plan: "FXWP-1",
      modified: "m",
      reason: "Medical advice",
    });
    expect(seen[1].body).toEqual({
      plan: "FXWP-1",
      modified: "m",
      reason: "Other",
      note: "Moved abroad",
    });
    expect(seen[0].key).toBe("k1");
  });

  it("TC-ADM-086-07 bad input is refused before the ERP: no key, unknown reason, empty or long Other text", async () => {
    const { POST } = await import("@/app/api/workout-plans/[plan]/end/route");
    expect(
      (await POST(call({ modified: "m", reason: "Medical advice" }, null), ctx))
        .status,
    ).toBe(400);
    expect(
      (await POST(call({ modified: "m", reason: "Bored" }), ctx)).status,
    ).toBe(422);
    expect(
      (await POST(call({ modified: "m", reason: "Other", note: " " }), ctx))
        .status,
    ).toBe(422);
    expect(
      (
        await POST(
          call({ modified: "m", reason: "Other", note: "x".repeat(201) }),
          ctx,
        )
      ).status,
    ).toBe(422);
  });

  it("TC-ADM-086-07 extend takes 1 to 4 weeks only, and a stale version is a 409", async () => {
    server.use(
      http.post(`${V1}extend_workout_plan`, () =>
        HttpResponse.json(
          { error: { code: "CONFLICT", message: "x" } },
          { status: 409 },
        ),
      ),
    );
    const { POST } =
      await import("@/app/api/workout-plans/[plan]/extend/route");
    expect((await POST(call({ modified: "m", weeks: 0 }), ctx)).status).toBe(
      422,
    );
    expect((await POST(call({ modified: "m", weeks: 5 }), ctx)).status).toBe(
      422,
    );
    expect((await POST(call({ modified: "m", weeks: 2 }), ctx)).status).toBe(
      409,
    );
  });

  it("TC-ADM-086-08 a refused user or an out-of-scope plan answers 403 or 404 and nothing else leaks", async () => {
    server.use(
      http.post(`${V1}end_workout_plan`, () =>
        HttpResponse.json(
          { error: { code: "FORBIDDEN", message: "ERP text" } },
          { status: 403 },
        ),
      ),
      http.post(`${V1}extend_workout_plan`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "ERP text" } },
          { status: 403 },
        ),
      ),
    );
    const end = await import("@/app/api/workout-plans/[plan]/end/route");
    const ext = await import("@/app/api/workout-plans/[plan]/extend/route");
    const a = await end.POST(
      call({ modified: "m", reason: "Medical advice" }),
      ctx,
    );
    expect(a.status).toBe(403);
    expect(JSON.stringify(await a.json())).not.toContain("ERP text");
    expect(
      (await ext.POST(call({ modified: "m", weeks: 2 }), ctx)).status,
    ).toBe(404);
  });
});
