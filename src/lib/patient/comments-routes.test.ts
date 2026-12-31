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
const erpComment = {
  id: "c1",
  author_name: "Dr Rao",
  text: "Review labs.",
  created_at: "2026-12-10T09:30:00.000Z",
  can_delete: true,
  deletable_until: "2026-12-10T09:45:00.000Z",
};
const post = (body: unknown, key: string | null = "k1") =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: JSON.stringify(body),
  });

describe("SHR-007 comments and activity routes (guide v2)", () => {
  it("TC-SHR-007-13 GET joins the comment thread and the activity sentences for the patient", async () => {
    const seen: string[] = [];
    server.use(
      http.get(`${V1}portal.patient.comments`, ({ request }) => {
        seen.push(new URL(request.url).searchParams.get("patient") ?? "");
        return HttpResponse.json({
          data: { comments: [erpComment], next: null },
        });
      }),
      http.get(`${V1}portal.patient.activity`, () =>
        HttpResponse.json({
          data: {
            entries: [
              {
                id: "a1",
                at: "2026-12-10T09:00:00.000Z",
                who: "Patient",
                text: "Assessment skipped",
              },
            ],
            next: null,
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/patients/[id]/comments/route");
    const res = (await GET(new Request("https://p.test/x"), ctx)) as Response;
    expect(new Set(seen)).toEqual(new Set(["FXO-1"]));
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect((await res.json()).data).toEqual({
      comments: [
        {
          id: "c1",
          author: "Dr Rao",
          text: "Review labs.",
          createdAt: "2026-12-10T09:30:00.000Z",
          canDelete: true,
          deletableUntil: "2026-12-10T09:45:00.000Z",
        },
      ],
      activity: [
        {
          id: "a1",
          who: "Patient",
          text: "Assessment skipped",
          createdAt: "2026-12-10T09:00:00.000Z",
        },
      ],
      commentsNext: null,
      activityNext: null,
    });
  });

  it("TC-SHR-007-20 GET with section and before asks the ERP for that list's next page only", async () => {
    const asked: string[] = [];
    server.use(
      http.get(`${V1}portal.patient.comments`, ({ request }) => {
        const url = new URL(request.url);
        asked.push(`comments:${url.searchParams.get("before")}`);
        return HttpResponse.json({
          data: { comments: [erpComment], next: "cursor-2" },
        });
      }),
      http.get(`${V1}portal.patient.activity`, () => {
        asked.push("activity");
        return HttpResponse.json({ data: { entries: [], next: null } });
      }),
    );
    const { GET } = await import("@/app/api/patients/[id]/comments/route");
    const res = (await GET(
      new Request("https://p.test/x?section=comments&before=cursor-1"),
      ctx,
    )) as Response;
    expect(asked).toEqual(["comments:cursor-1"]);
    const body = (await res.json()).data;
    expect(body.comments).toHaveLength(1);
    expect(body.commentsNext).toBe("cursor-2");
    expect(body.activity).toEqual([]);
  });

  it("TC-SHR-007-21 GET refuses an unknown section or a section without a cursor", async () => {
    const { GET } = await import("@/app/api/patients/[id]/comments/route");
    const bad = (await GET(
      new Request("https://p.test/x?section=other&before=c"),
      ctx,
    )) as Response;
    const none = (await GET(
      new Request("https://p.test/x?section=comments"),
      ctx,
    )) as Response;
    expect(bad.status).toBe(422);
    expect(none.status).toBe(422);
  });

  it("TC-SHR-007-14 a user without comment.view gets 'not_available' (the section is left out); out of scope is not_found", async () => {
    server.use(
      http.get(`${V1}portal.patient.comments`, () =>
        HttpResponse.json(
          { error: { code: "FORBIDDEN", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    const { GET } = await import("@/app/api/patients/[id]/comments/route");
    const forbidden = (await GET(
      new Request("https://p.test/x"),
      ctx,
    )) as Response;
    expect(forbidden.status).toBe(404);
    expect((await forbidden.json()).error.code).toBe("not_available");
    server.use(
      http.get(`${V1}portal.patient.comments`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    const scope = (await GET(new Request("https://p.test/x"), ctx)) as Response;
    expect((await scope.json()).error.code).toBe("not_found");
  });

  it("TC-SHR-007-15 POST needs an Idempotency-Key, sends it with the patient and text, and returns the new comment", async () => {
    let sent: Record<string, unknown> = {};
    let key: string | null = null;
    server.use(
      http.post(`${V1}portal.patient.add_comment`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        key = request.headers.get("Idempotency-Key");
        return HttpResponse.json({ data: { comment: erpComment } });
      }),
    );
    const { POST } = await import("@/app/api/patients/[id]/comments/route");
    expect(
      ((await POST(post({ text: "Hi" }, null), ctx)) as Response).status,
    ).toBe(400);
    const res = (await POST(
      post({ text: " Visit went well " }),
      ctx,
    )) as Response;
    expect(key).toBe("k1");
    expect(sent).toEqual({ patient: "FXO-1", text: "Visit went well" });
    expect((await res.json()).data.author).toBe("Dr Rao");
    expect(((await POST(post({ text: "   " }), ctx)) as Response).status).toBe(
      422,
    );
  });

  it("TC-SHR-007-16 DELETE maps the ERP answers: gone, window over, not the author, already deleted", async () => {
    const { POST } =
      await import("@/app/api/patients/[id]/comments/delete/route");
    const answer = (code: string, status: number) =>
      server.use(
        http.post(`${V1}portal.patient.delete_comment`, () =>
          HttpResponse.json({ error: { code, message: "x" } }, { status }),
        ),
      );
    server.use(
      http.post(`${V1}portal.patient.delete_comment`, () =>
        HttpResponse.json({ data: { deleted: true } }),
      ),
    );
    expect(((await POST(post({ comment: "c1" }))) as Response).status).toBe(
      200,
    );
    answer("CONFLICT", 409);
    expect(
      (await ((await POST(post({ comment: "c1" }))) as Response).json()).error
        .code,
    ).toBe("delete_window_over");
    answer("FORBIDDEN", 403);
    expect(
      (await ((await POST(post({ comment: "c1" }))) as Response).json()).error
        .code,
    ).toBe("not_author");
    answer("NOT_FOUND", 404);
    expect(((await POST(post({ comment: "c1" }))) as Response).status).toBe(
      404,
    );
    expect(((await POST(post({}))) as Response).status).toBe(422);
  });
});
