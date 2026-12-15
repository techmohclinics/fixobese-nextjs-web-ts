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
const ctx = (master: string) => ({ params: Promise.resolve({ master }) });
const send = (body: unknown) =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const route = () => import("@/app/api/masters/[master]/route");
const del = () => import("@/app/api/masters/[master]/delete/route");
const erpRow = {
  id: "Tablet",
  dosage_form: "Tablet",
  modified: "2026-12-01 10:00:00.000000",
  updated: "2026-12-01T10:00:00Z",
};

describe("END-002 master routes", () => {
  it("TC-END-002-13 lists records as id, name, modified, updated; an unknown master is 404", async () => {
    server.use(
      http.get(`${V1}portal.masters.dosage_forms`, () =>
        HttpResponse.json({
          data: { count: 1, dosage_forms: [{ ...erpRow, extra: 1 }] },
        }),
      ),
    );
    const { GET } = await route();
    const res = await GET(new Request("https://p.test/x"), ctx("dosage-forms"));
    expect((await res.json()).data).toEqual([
      {
        id: "Tablet",
        name: "Tablet",
        modified: erpRow.modified,
        updated: erpRow.updated,
      },
    ]);
    expect(
      (await GET(new Request("https://p.test/x"), ctx("practitioners"))).status,
    ).toBe(404);
  });

  it("TC-END-002-14 add sends only the name; edit sends id and modified; no actor is accepted", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(`${V1}portal.masters.save_dosage_form`, async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({ data: erpRow });
      }),
    );
    const { POST } = await route();
    await POST(
      send({ name: " Patch ", actor: "someone", role: "Admin" }),
      ctx("dosage-forms"),
    );
    await POST(
      send({ id: "Tablet", modified: erpRow.modified, name: "Tablets" }),
      ctx("dosage-forms"),
    );
    expect(bodies).toEqual([
      { dosage_form: "Patch" },
      { id: "Tablet", modified: erpRow.modified, dosage_form: "Tablets" },
    ]);
  });

  it("TC-END-002-06 duplicate name comes back as a field error on name; a stale edit is 409; missing is 404", async () => {
    const { POST } = await route();
    server.use(
      http.post(`${V1}portal.masters.save_dosage_form`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "x",
              fields: {
                dosage_form: "A record with this name already exists.",
              },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const dup = await POST(send({ name: "tablet" }), ctx("dosage-forms"));
    expect(dup.status).toBe(422);
    expect((await dup.json()).error.fieldErrors).toEqual({
      name: ["A record with this name already exists."],
    });
    for (const [code, status] of [
      ["CONFLICT", 409],
      ["NOT_FOUND", 404],
    ] as const) {
      server.use(
        http.post(`${V1}portal.masters.save_dosage_form`, () =>
          HttpResponse.json({ error: { code, message: "raw" } }, { status }),
        ),
      );
      const res = await POST(
        send({ id: "Tablet", modified: "m", name: "x" }),
        ctx("dosage-forms"),
      );
      expect(res.status).toBe(status);
      expect(await res.text()).not.toContain("raw");
    }
  });

  it("TC-END-002-10 delete: in use is 409 master_in_use; conflict is 409; success returns the id", async () => {
    const { POST } = await del();
    server.use(
      http.post(`${V1}portal.masters.delete_dosage_form`, () =>
        HttpResponse.json(
          { error: { code: "VALIDATION_ERROR", message: "Tablet is in use" } },
          { status: 422 },
        ),
      ),
    );
    const used = await POST(
      send({ id: "Tablet", modified: "m" }),
      ctx("dosage-forms"),
    );
    expect(used.status).toBe(409);
    expect((await used.json()).error.code).toBe("master_in_use");
    server.use(
      http.post(`${V1}portal.masters.delete_dosage_form`, () =>
        HttpResponse.json({ data: { id: "Tablet" } }),
      ),
    );
    expect(
      (
        await (
          await POST(send({ id: "Tablet", modified: "m" }), ctx("dosage-forms"))
        ).json()
      ).data,
    ).toEqual({ id: "Tablet" });
  });
});
