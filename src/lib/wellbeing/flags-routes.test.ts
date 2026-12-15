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

const erpRow = {
  flag: "WF-1",
  patient: "FXO-0012",
  patient_name: "Anita Shah",
  clinic: "Fixobese Surat",
  since: "2026-12-05",
  escalated: true,
  escalated_by: "Priya",
  hunger: "Increased",
  mood: "Very bad",
  entries: [{ reason: "Persistent nausea", days: 3 }],
  medicines: [{ name: "Semaglutide", dose: "1.0 mg · Once a week" }],
};
const post = (body: unknown) =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

describe("END-025 / END-026 routes", () => {
  it("TC-END-025-10 maps hunger and mood (Very bad shows Bad), forwards paging and is uncached", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.wellbeing_flags.flags`, ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({
          data: { page: 1, page_size: 20, total: 1, rows: [erpRow] },
        });
      }),
    );
    const { GET } = await import("@/app/api/wellbeing-flags/route");
    const res = (await GET(
      new Request("https://p.test/api/wellbeing-flags?page=1&pageSize=20"),
    )) as Response;
    expect(seen).toContain("page_size=20");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const row = (await res.json()).data.rows[0];
    expect(row).toMatchObject({
      id: "WF-1",
      patientId: "FXO-0012",
      hunger: "UP",
      mood: "BAD",
      escalated: true,
    });
    expect(
      ((await GET(new Request("https://p.test/x?pageSize=99"))) as Response)
        .status,
    ).toBe(422);
  });

  it("TC-END-026-10 action sends the flag id; a second call is 409 already_actioned; an unknown or out-of-scope flag is 404", async () => {
    let sent: unknown = null;
    server.use(
      http.post(`${V1}portal.wellbeing_flags.action`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({
          data: { flag: "WF-1", status: "Actioned", at: "x" },
        });
      }),
    );
    const { POST } = await import("@/app/api/wellbeing-flags/action/route");
    expect(((await POST(post({ flag: "WF-1" }))) as Response).status).toBe(200);
    expect(sent).toEqual({ flag: "WF-1" });
    const answer = (code: string, status: number) =>
      server.use(
        http.post(`${V1}portal.wellbeing_flags.action`, () =>
          HttpResponse.json({ error: { code, message: "x" } }, { status }),
        ),
      );
    answer("CONFLICT", 409);
    expect(
      (await ((await POST(post({ flag: "WF-1" }))) as Response).json()).error
        .code,
    ).toBe("already_actioned");
    answer("OUT_OF_SCOPE", 403);
    expect(((await POST(post({ flag: "WF-9" }))) as Response).status).toBe(404);
    answer("FORBIDDEN", 403);
    expect(((await POST(post({ flag: "WF-1" }))) as Response).status).toBe(403);
    expect(((await POST(post({}))) as Response).status).toBe(422);
  });
});
