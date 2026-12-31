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

describe("ADM-010 mark a patient active or inactive", () => {
  it("TC-ADM-010-03 sends the patient from the path and the new state, and returns the ERP's answer", async () => {
    let sent: unknown;
    server.use(
      http.post(`${V1}portal.patient.set_active`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ data: { id: "FXO-1", is_active: false } });
      }),
    );
    const { POST } = await import("@/app/api/patients/[id]/active/route");
    const res = (await POST(post({ active: false }), ctx)) as Response;
    expect(res.status).toBe(200);
    expect(sent).toEqual({ patient: "FXO-1", active: false });
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect((await res.json()).data).toEqual({ id: "FXO-1", active: false });
  });

  it("TC-ADM-010-05 a patient outside the user's scope is the same 404 as an unknown one; a capability refusal is a 403", async () => {
    server.use(
      http.post(`${V1}portal.patient.set_active`, async ({ request }) => {
        const { patient } = (await request.json()) as { patient: string };
        return patient === "FXO-1"
          ? HttpResponse.json(
              {
                error: {
                  code: "OUT_OF_SCOPE",
                  message: "This patient isn't in your care.",
                },
              },
              { status: 403 },
            )
          : HttpResponse.json(
              { error: { code: "FORBIDDEN", message: "No." } },
              { status: 403 },
            );
      }),
    );
    const { POST } = await import("@/app/api/patients/[id]/active/route");
    const outOfScope = (await POST(post({ active: true }), ctx)) as Response;
    expect(outOfScope.status).toBe(404);
    const refused = (await POST(post({ active: true }), {
      params: Promise.resolve({ id: "FXO-2" }),
    })) as Response;
    expect(refused.status).toBe(403);
  });

  it("TC-ADM-010-07 a body without a true or false state is refused before the ERP is asked", async () => {
    const asked = vi.fn();
    server.use(
      http.post(`${V1}portal.patient.set_active`, () => {
        asked();
        return HttpResponse.json({ data: {} });
      }),
    );
    const { POST } = await import("@/app/api/patients/[id]/active/route");
    const res = (await POST(post({ active: "yes" }), ctx)) as Response;
    expect(res.status).toBe(422);
    expect(asked).not.toHaveBeenCalled();
  });
});
