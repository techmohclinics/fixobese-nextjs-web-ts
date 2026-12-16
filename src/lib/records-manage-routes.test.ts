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

const ctx = { params: Promise.resolve({ id: "doc1" }) };
const post = (body: unknown, key?: string) =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: JSON.stringify(body),
  });
const refuse = (code: string, status: number, fields?: object) =>
  HttpResponse.json(
    { error: { code, message: "raw text", ...(fields ? { fields } : {}) } },
    { status },
  );

describe("records edits (C29)", () => {
  it("TC-ADM-116-07 rename sends document and name, returns the saved name, and refused names come back as field names only", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(`${V1}portal.records.rename`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          data: { id: "doc1", name: "Lipid profile Dec" },
        });
      }),
    );
    const { POST } = await import("@/app/api/records/[id]/rename/route");
    const ok = await POST(post({ name: "  Lipid   profile Dec " }), ctx);
    expect(sent).toEqual({ document: "doc1", name: "  Lipid   profile Dec " });
    expect((await ok.json()).data).toEqual({ name: "Lipid profile Dec" });
    server.use(
      http.post(`${V1}portal.records.rename`, () =>
        refuse("VALIDATION_ERROR", 422, { name: "Use up to 60 characters." }),
      ),
    );
    const bad = await POST(post({ name: "x".repeat(70) }), ctx);
    expect(bad.status).toBe(422);
    const body = await bad.json();
    expect(body.error.details).toEqual({ fields: ["name"] });
    expect(JSON.stringify(body)).not.toContain("Use up to");
  });

  it("TC-ADM-116-08 a deleted or unknown document is 404, out of scope is 404, without document.manage the 403 is passed on", async () => {
    const { POST } = await import("@/app/api/records/[id]/rename/route");
    for (const [code, status, expected] of [
      ["NOT_FOUND", 404, 404],
      ["OUT_OF_SCOPE", 403, 404],
      ["FORBIDDEN", 403, 403],
    ] as const) {
      server.use(
        http.post(`${V1}portal.records.rename`, () => refuse(code, status)),
      );
      expect((await POST(post({ name: "a" }), ctx)).status).toBe(expected);
    }
  });

  it("TC-ADM-117-07 move sends category and type (null when left out) and maps the answer; a document already there is a refused category", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(`${V1}portal.records.move`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          data: {
            id: "doc1",
            category: "Reports",
            document_type: "Lab report",
          },
        });
      }),
    );
    const { POST } = await import("@/app/api/records/[id]/move/route");
    const ok = await POST(
      post({ category: "Reports", documentType: "Lab report" }),
      ctx,
    );
    expect(sent).toEqual({
      document: "doc1",
      category: "Reports",
      document_type: "Lab report",
    });
    expect((await ok.json()).data).toEqual({
      category: "Reports",
      documentType: "Lab report",
    });
    await POST(post({ category: "Reports" }), ctx);
    expect(sent.document_type).toBeNull();
    expect((await POST(post({ category: "Elsewhere" }), ctx)).status).toBe(422);
    server.use(
      http.post(`${V1}portal.records.move`, () =>
        refuse("VALIDATION_ERROR", 422, { category: "x" }),
      ),
    );
    expect(
      (await (await POST(post({ category: "Reports" }), ctx)).json()).error
        .details,
    ).toEqual({ fields: ["category"] });
  });

  it("TC-ADM-118-08 delete needs an Idempotency-Key and passes it on; a patient's upload is refused on document", async () => {
    let key = "";
    server.use(
      http.post(`${V1}portal.records.delete`, ({ request }) => {
        key = request.headers.get("Idempotency-Key") ?? "";
        return HttpResponse.json({ data: {} });
      }),
    );
    const { POST } = await import("@/app/api/records/[id]/delete/route");
    expect((await POST(post({}), ctx)).status).toBe(400);
    expect((await POST(post({}, "k-1"), ctx)).status).toBe(200);
    expect(key).toBe("k-1");
    server.use(
      http.post(`${V1}portal.records.delete`, () =>
        refuse("VALIDATION_ERROR", 422, { document: "x" }),
      ),
    );
    expect(
      (await (await POST(post({}, "k-2"), ctx)).json()).error.details,
    ).toEqual({ fields: ["document"] });
  });

  it("TC-ADM-119-08 remove sends the reason, keeps the text only for Other, and needs an Idempotency-Key", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(`${V1}portal.records.remove`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ data: { id: "doc1" } });
      }),
    );
    const { POST } = await import("@/app/api/records/[id]/remove/route");
    expect((await POST(post({ reason: "Duplicate" }), ctx)).status).toBe(400);
    await POST(
      post({ reason: "Duplicate", reasonText: "leaked text" }, "k-1"),
      ctx,
    );
    expect(sent).toEqual({
      document: "doc1",
      reason: "Duplicate",
      reason_text: null,
    });
    await POST(
      post({ reason: "Other", reasonText: "Belongs to another visit" }, "k-2"),
      ctx,
    );
    expect(sent).toEqual({
      document: "doc1",
      reason: "Other",
      reason_text: "Belongs to another visit",
    });
    expect((await POST(post({ reason: "Bored" }, "k-3"), ctx)).status).toBe(
      422,
    );
  });

  it("TC-ADM-117-08 the upload options are the active types of each category, uncached", async () => {
    server.use(
      http.get(`${V1}portal.records.upload_options`, () =>
        HttpResponse.json({
          data: {
            categories: [
              { category: "Prescriptions", types: ["Prescription"] },
              { category: "Reports", types: ["Lab report", "Other"] },
            ],
            formats: ["pdf"],
            max_mb: 10,
          },
        }),
      ),
    );
    const { GET } = await import("@/app/api/records/upload-options/route");
    const res = await GET();
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect((await res.json()).data.categories[1]).toEqual({
      category: "Reports",
      types: ["Lab report", "Other"],
    });
  });
});
