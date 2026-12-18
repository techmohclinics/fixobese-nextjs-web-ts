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

const ctx = { params: Promise.resolve({ id: "FXSR-00007" }) };
const post = (body: unknown, key?: string) =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: JSON.stringify(body),
  });
const erpRow = (over: object = {}) => ({
  id: "FXSR-00007",
  patient: "FXPAT-12",
  patient_name: "Asha Patel",
  clinic: "T1",
  trainer: "Rohan Desai",
  plan_status: "No plan",
  status: "New",
  requested_at: "2026-12-16T04:10:22.481Z",
  contacted_at: null,
  closed_at: null,
  close_note: null,
  booked_at: null,
  ...over,
});

describe("session requests routes (B29)", () => {
  it("TC-ADM-088-08 the list is mapped, the status defaults to pending, and the filter and paging go to the ERP", async () => {
    let query = "";
    server.use(
      http.get(
        `${V1}portal.session_requests.session_requests`,
        ({ request }) => {
          query = new URL(request.url).search;
          return HttpResponse.json({
            data: { requests: [erpRow()], count: 1, new: 1 },
          });
        },
      ),
    );
    const { GET } = await import("@/app/api/session-requests/route");
    const res = await GET(new Request("https://p.test/x"));
    expect(query).toContain("status=pending");
    expect(query).toContain("page_size=25");
    expect((await res.json()).data).toEqual({
      rows: [
        {
          id: "FXSR-00007",
          patientId: "FXPAT-12",
          patientName: "Asha Patel",
          clinic: "T1",
          clinicName: null,
          trainer: "Rohan Desai",
          planStatus: "No plan",
          status: "New",
          requestedAt: "2026-12-16T04:10:22.481Z",
          closeNote: null,
        },
      ],
      total: 1,
      newCount: 1,
    });
    await GET(
      new Request(
        "https://p.test/x?status=Closed&page=2&pageSize=10&clinic=T1",
      ),
    );
    expect(query).toContain("status=Closed");
    expect(query).toContain("page=2");
    expect(query).toContain("clinic=T1");
    expect(
      (await GET(new Request("https://p.test/x?status=Bored"))).status,
    ).toBe(422);
  });

  it("TC-ADM-088-06 out of scope is 404 and without session_request.work the 403 is passed on", async () => {
    const { GET } = await import("@/app/api/session-requests/route");
    server.use(
      http.get(`${V1}portal.session_requests.session_requests`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await GET(new Request("https://p.test/x?clinic=T9"))).status).toBe(
      404,
    );
    server.use(
      http.get(`${V1}portal.session_requests.session_requests`, () =>
        HttpResponse.json(
          { error: { code: "FORBIDDEN", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await GET(new Request("https://p.test/x"))).status).toBe(403);
  });

  it("TC-ADM-089-08 contacted and booked send the request id with the Idempotency-Key and return the row; no key is refused", async () => {
    const seen: Record<string, { body: unknown; key: string | null }> = {};
    for (const e of [
      "mark_session_request_contacted",
      "mark_session_request_booked",
    ])
      server.use(
        http.post(`${V1}portal.session_requests.${e}`, async ({ request }) => {
          seen[e] = {
            body: await request.json(),
            key: request.headers.get("Idempotency-Key"),
          };
          return HttpResponse.json({
            data: erpRow({
              status: e.endsWith("contacted") ? "Contacted" : "Session booked",
            }),
          });
        }),
      );
    const contacted =
      await import("@/app/api/session-requests/[id]/contacted/route");
    const booked = await import("@/app/api/session-requests/[id]/booked/route");
    expect((await contacted.POST(post({}), ctx)).status).toBe(400);
    const a = await contacted.POST(post({}, "k1"), ctx);
    expect((await a.json()).data.status).toBe("Contacted");
    const b = await booked.POST(post({}, "k2"), ctx);
    expect((await b.json()).data.status).toBe("Session booked");
    expect(seen.mark_session_request_contacted).toEqual({
      body: { request_id: "FXSR-00007" },
      key: "k1",
    });
    expect(seen.mark_session_request_booked.key).toBe("k2");
  });

  it("TC-ADM-089-09 close sends the note; a refused note names the field only; a request no longer open is 409 session_request_not_open with its status", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(
        `${V1}portal.session_requests.close_session_request`,
        async ({ request }) => {
          sent = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({
            data: erpRow({ status: "Closed", close_note: "Called, declined" }),
          });
        },
      ),
    );
    const { POST } =
      await import("@/app/api/session-requests/[id]/close/route");
    const ok = await POST(post({ note: "Called, declined" }, "k"), ctx);
    expect(sent).toEqual({
      request_id: "FXSR-00007",
      note: "Called, declined",
    });
    expect((await ok.json()).data).toMatchObject({
      status: "Closed",
      closeNote: "Called, declined",
    });
    expect((await POST(post({}, "k"), ctx)).status).toBe(422);
    server.use(
      http.post(`${V1}portal.session_requests.close_session_request`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Keep it to 300 characters.",
              fields: { note: "x" },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const refused = await POST(post({ note: "x" }, "k"), ctx);
    expect((await refused.json()).error.details).toEqual({ fields: ["note"] });
    server.use(
      http.post(`${V1}portal.session_requests.close_session_request`, () =>
        HttpResponse.json(
          {
            error: {
              code: "SESSION_REQUEST_NOT_OPEN",
              message: "This request is closed.",
              details: { status: "Closed" },
            },
          },
          { status: 409 },
        ),
      ),
    );
    const closed = await POST(post({ note: "x" }, "k"), ctx);
    expect(closed.status).toBe(409);
    const body = await closed.json();
    expect(body.error.code).toBe("session_request_not_open");
    expect(body.error.details).toEqual({ status: "Closed" });
    expect(JSON.stringify(body)).not.toContain("This request is closed");
  });
});
