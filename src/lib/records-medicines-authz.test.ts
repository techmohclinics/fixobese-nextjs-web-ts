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

const refuse = (code: string, status: number) =>
  HttpResponse.json(
    { error: { code, message: "ERP raw text for FXO-999" } },
    { status },
  );
const json = (body: unknown) =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const get = (path = "") => new Request(`https://p.test/x${path}`);
const idCtx = (id: string) => ({ params: Promise.resolve({ id }) });

type Call = { name: string; erp: string; run: () => Promise<Response> };
const calls = (patient: string): Call[] => [
  {
    name: "records list",
    erp: "portal.records.documents",
    run: async () =>
      (await import("@/app/api/patients/[id]/records/route")).GET(
        get(),
        idCtx(patient),
      ),
  },
  {
    name: "medicines summary",
    erp: "portal.medicines.summary",
    run: async () =>
      (await import("@/app/api/patients/[id]/medicines/summary/route")).GET(
        get(),
        idCtx(patient),
      ),
  },
  {
    name: "medicines day",
    erp: "portal.medicines.day",
    run: async () =>
      (await import("@/app/api/patients/[id]/medicines/day/route")).GET(
        get("?date=2026-12-10"),
        idCtx(patient),
      ),
  },
  {
    name: "medicines history",
    erp: "portal.medicines.history",
    run: async () =>
      (await import("@/app/api/patients/[id]/medicines/history/route")).GET(
        get(),
        idCtx(patient),
      ),
  },
  {
    name: "upload init",
    erp: "files.init_upload",
    run: async () =>
      (await import("@/app/api/records/upload/init/route")).POST(
        json({
          patient,
          fileName: "a.pdf",
          size: 10,
          category: "Reports",
          docType: "Other",
          documentName: "A",
          note: null,
          documentDate: null,
        }),
      ),
  },
  {
    name: "upload complete",
    erp: "files.complete",
    run: async () =>
      (await import("@/app/api/records/upload/complete/route")).POST(
        json({ ticket: "tk" }),
      ),
  },
];

describe("records and medicines authorization (ADM-103, ADM-122)", () => {
  it("TC-ADM-122-03 a foreign patient and an unknown one get the same answer on every call, with no ERP text", async () => {
    for (const c of calls("FXO-FOREIGN")) {
      server.use(http.all(`${V1}${c.erp}`, () => refuse("OUT_OF_SCOPE", 403)));
      const foreign = await c.run();
      const unknown = await calls("FXO-UNKNOWN")
        .find((x) => x.name === c.name)!
        .run();
      const a = await foreign.text();
      const b = await unknown.text();
      expect(foreign.status, c.name).toBe(404);
      expect(unknown.status, c.name).toBe(404);
      expect(a.replace(/FXO-\w+/g, "")).toBe(b.replace(/FXO-\w+/g, ""));
      expect(a, c.name).not.toContain("ERP raw text");
    }
  });

  it("TC-ADM-103-01 a role without the capability gets 403 on every call, with no ERP text", async () => {
    for (const c of calls("FXO-1")) {
      server.use(http.all(`${V1}${c.erp}`, () => refuse("FORBIDDEN", 403)));
      const res = await c.run();
      expect(res.status, c.name).toBe(403);
      expect(await res.text(), c.name).not.toContain("ERP raw text");
    }
  });

  it("TC-ADM-122-02 an upload by a role without document.upload is refused at both steps", async () => {
    for (const c of calls("FXO-1").filter((x) => x.name.startsWith("upload"))) {
      server.use(http.all(`${V1}${c.erp}`, () => refuse("FORBIDDEN", 403)));
      expect((await c.run()).status).toBe(403);
    }
  });

  it("TC-ADM-103-04 scope is asked of the ERP on every call (a patient who left the clinic is gone at once)", async () => {
    let scoped = false;
    server.use(
      http.get(`${V1}portal.medicines.summary`, () =>
        scoped ? refuse("OUT_OF_SCOPE", 403) : HttpResponse.json({ data: {} }),
      ),
    );
    const { GET } =
      await import("@/app/api/patients/[id]/medicines/summary/route");
    const first = await GET(get(), idCtx("FXO-1"));
    expect(first.status).not.toBe(404);
    scoped = true;
    expect((await GET(get(), idCtx("FXO-1"))).status).toBe(404);
  });
});
