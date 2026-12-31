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

const post = (body: unknown) =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const input = {
  patient: "FXO-1",
  fileName: "blood.pdf",
  size: 1200,
  category: "Reports",
  docType: "Lab report",
  documentName: "Blood report",
  note: "  ",
  documentDate: "2026-12-10",
};

describe("clinic upload (ADM-114, ADM-115)", () => {
  it("TC-ADM-115-01 init sends the ERP's fields and returns the link and ticket, uncached", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(`${V1}files.init_upload`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          data: {
            upload_url: "https://s3.test/x",
            method: "PUT",
            headers: { "Content-Type": "application/pdf" },
            ticket: "tk",
          },
        });
      }),
    );
    const { POST } = await import("@/app/api/records/upload/init/route");
    const res = await POST(post(input));
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(sent).toMatchObject({
      patient: "FXO-1",
      file_name: "blood.pdf",
      category: "Reports",
      doc_type: "Lab report",
      document_name: "Blood report",
      note: null,
      document_date: "2026-12-10",
    });
    const json = await res.json();
    expect(json.data.ticket).toBe("tk");
  });

  it("TC-ADM-115-04 a refused field comes back as its name only", async () => {
    server.use(
      http.post(`${V1}files.init_upload`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "raw",
              fields: { size: "too big" },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const { POST } = await import("@/app/api/records/upload/init/route");
    const res = await POST(post(input));
    expect(res.status).toBe(422);
    const text = await res.text();
    expect(text).toContain("size");
    expect(text).not.toContain("too big");
  });

  it("TC-ADM-115-08 an out-of-scope or forbidden patient is refused and a bad body is 422", async () => {
    server.use(
      http.post(`${V1}files.init_upload`, () =>
        HttpResponse.json(
          { error: { code: "FORBIDDEN", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    const { POST } = await import("@/app/api/records/upload/init/route");
    expect((await POST(post(input))).status).toBe(403);
    expect((await POST(post({ patient: "" }))).status).toBe(422);
  });

  it("TC-ADM-115-03 complete sends the ticket and returns the document; 503 is passed on", async () => {
    let calls = 0;
    server.use(
      http.post(`${V1}files.complete`, async ({ request }) => {
        calls += 1;
        expect(await request.json()).toEqual({ ticket: "tk" });
        return calls === 1
          ? HttpResponse.json(
              { error: { code: "PROVIDER_UNAVAILABLE", message: "x" } },
              { status: 503 },
            )
          : HttpResponse.json({
              data: { file: "f", file_name: "a", size: 1, document: "d1" },
            });
      }),
    );
    const { POST } = await import("@/app/api/records/upload/complete/route");
    expect((await POST(post({ ticket: "tk" }))).status).toBe(503);
    const ok = await POST(post({ ticket: "tk" }));
    expect((await ok.json()).data).toEqual({ document: "d1" });
  });
});
