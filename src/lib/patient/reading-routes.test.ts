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

const ctx = { params: Promise.resolve({ id: "FXO-0012" }) };
const post = (body: unknown, key: string | null = "k1") =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: JSON.stringify(body),
  });

describe("END-010 readings route", () => {
  it("TC-END-010-11 sends only kind, patient and value with the key; out of scope is 404; bad input is 422", async () => {
    let sent: unknown = null;
    let key: string | null = null;
    server.use(
      http.post(`${V1}portal.health.record_body_comp`, async ({ request }) => {
        sent = await request.json();
        key = request.headers.get("Idempotency-Key");
        return HttpResponse.json({ data: { care_team_told: false, item: {} } });
      }),
    );
    const { POST } = await import("@/app/api/patients/[id]/readings/route");
    expect(
      ((await POST(post({ kind: "body_fat", value: 28.4 }), ctx)) as Response)
        .status,
    ).toBe(200);
    expect(sent).toEqual({
      kind: "body_fat",
      patient: "FXO-0012",
      value: 28.4,
    });
    expect(key).toBe("k1");
    expect(
      ((await POST(post({ kind: "weight", value: 5 }), ctx)) as Response)
        .status,
    ).toBe(422);
    expect(
      ((await POST(post({ kind: "body_fat", value: 2.9 }), ctx)) as Response)
        .status,
    ).toBe(422);
    expect(
      (
        (await POST(
          post({ kind: "body_fat", value: 30 }, null),
          ctx,
        )) as Response
      ).status,
    ).toBe(422);
    server.use(
      http.post(`${V1}portal.health.record_body_comp`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect(
      ((await POST(post({ kind: "body_fat", value: 30 }), ctx)) as Response)
        .status,
    ).toBe(404);
  });
});
