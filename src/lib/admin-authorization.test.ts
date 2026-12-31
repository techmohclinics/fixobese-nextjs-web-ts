// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

/**
 * ADM-008: authorization and scope rules of the admin surfaces, proven on the BFF routes
 * with a fake ERP that answers like the real one. The ERP decides capability and clinic
 * scope; this suite proves what the portal adds: no ERP call and no success without a
 * session, "not yours" looks exactly like "does not exist", and the ERP's refusals reach
 * the browser as generic 403/404 with none of its own wording.
 * There is no Super-admin in this portal and no /api/admin prefix (routes are flat), so
 * the matrix is written over the real routes and the capabilities the ERP names.
 */
const BASE = "https://erp.fixobese.test";
const V1 = `${BASE}/api/method/fixobese.api.v1.`;
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined),
  }),
}));
vi.mock("server-only", () => ({}));

const erpCalls: string[] = [];
const server = setupServer(
  http.all(`${V1}*`, ({ request }) => {
    erpCalls.push(new URL(request.url).pathname);
    return HttpResponse.json(
      { error: { code: "UNAUTHENTICATED", message: "x" } },
      { status: 401 },
    );
  }),
);
beforeEach(() => {
  server.listen();
  vi.resetModules();
  vi.stubEnv("ERPNEXT_BASE_URL", BASE);
  jar.clear();
  erpCalls.length = 0;
});
afterEach(() => {
  server.resetHandlers();
  server.close();
  vi.unstubAllEnvs();
});

const signedIn = () => {
  jar.set("fixobese_access", "fxa_1");
  jar.set("fixobese_refresh", "fxr_1");
};
const erp = (method: string, code: string, status: number, message = "x") =>
  server.use(
    http.all(`${V1}${method}`, () =>
      HttpResponse.json({ error: { code, message } }, { status }),
    ),
  );
const json = (body: unknown) =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const ctx = { params: Promise.resolve({ id: "FXO-1", master: "x" }) };

const modules = import.meta.glob("/src/app/api/**/route.ts");
const postRoutes = Object.keys(modules).filter(
  (path) =>
    !path.includes("/api/auth/") &&
    !path.includes("/api/me") &&
    !path.includes("/api/ui-labels"),
);

describe("ADM-008 authorization and scope", () => {
  it("TC-ADM-008-05 without a session no mutation route succeeds or reaches the ERP", async () => {
    let checked = 0;
    let unauthorised = 0;
    for (const path of postRoutes) {
      const mod = (await modules[path]()) as {
        POST?: (r: Request, c: typeof ctx) => Promise<Response>;
      };
      if (!mod.POST) continue;
      checked += 1;
      const res = await mod.POST(json({}), ctx);
      expect(res.status, path).toBeGreaterThanOrEqual(400);
      expect(res.status, path).toBeLessThan(500);
      if (res.status === 401) unauthorised += 1;
    }
    expect(checked).toBeGreaterThan(20);
    expect(unauthorised).toBeGreaterThan(0);
    expect(erpCalls).toEqual([]);
  });

  it("TC-ADM-008-01 a patient outside the user's clinics answers exactly like an unknown one", async () => {
    signedIn();
    const reads: [string, string][] = [
      [
        "/src/app/api/patients/[id]/records/route.ts",
        "portal.records.documents",
      ],
      [
        "/src/app/api/patients/[id]/trainer/route.ts",
        "portal.activity.trainer",
      ],
      [
        "/src/app/api/patients/[id]/trainer/options/route.ts",
        "portal.activity.trainer_options",
      ],
    ];
    for (const [path, method] of reads) {
      const { GET } = (await modules[path]()) as {
        GET: (r: Request, c: typeof ctx) => Promise<Response>;
      };
      erp(method, "OUT_OF_SCOPE", 403, "This patient isn't in your care.");
      const foreign = await GET(new Request("https://p.test/x"), ctx);
      erp(method, "NOT_FOUND", 404, "No such patient FXO-9.");
      const unknown = await GET(new Request("https://p.test/x"), ctx);
      expect(foreign.status, path).toBe(404);
      expect(unknown.status, path).toBe(404);
      const [a, b] = [await foreign.text(), await unknown.text()];
      expect(a, path).toBe(b);
      expect(a).not.toMatch(/care|FXO-9|patient/i);
    }
  });

  it("TC-ADM-008-02 inside the user's clinics the data is returned, for every clinic the ERP allows", async () => {
    signedIn();
    server.use(
      http.get(`${V1}portal.scheduling.after_counselling`, ({ request }) => {
        const clinic = new URL(request.url).searchParams.get("clinic");
        return HttpResponse.json({
          data: {
            items: [
              {
                patient: `P-${clinic}`,
                name: "N",
                clinic: clinic ?? "A",
                session_at: "2027-03-03T05:30:00.000Z",
                appointments_booked: false,
              },
            ],
            total: 1,
            page: 1,
            page_size: 20,
          },
        });
      }),
    );
    const { GET } = (await modules[
      "/src/app/api/callbacks/after-counselling/route.ts"
    ]()) as {
      GET: (r: Request) => Promise<Response>;
    };
    for (const clinic of ["A", "B"]) {
      const res = await GET(new Request(`https://p.test/x?clinic=${clinic}`));
      expect(res.status).toBe(200);
      expect((await res.json()).data.rows[0].patient).toBe(`P-${clinic}`);
    }
  });

  it("TC-ADM-008-03 a missing capability is a generic 403 on admin reads and writes, with none of the ERP's wording", async () => {
    signedIn();
    const cases: [string, string, "GET" | "POST", unknown][] = [
      [
        "/src/app/api/callbacks/after-counselling/route.ts",
        "portal.scheduling.after_counselling",
        "GET",
        null,
      ],
      [
        "/src/app/api/patients/[id]/trainer/assign/route.ts",
        "portal.activity.assign_trainer",
        "POST",
        { trainer: "S1", effectiveFrom: "2099-01-01" },
      ],
      [
        "/src/app/api/masters/diet-templates/route.ts",
        "portal.masters.diet_templates",
        "GET",
        null,
      ],
      [
        "/src/app/api/patients/[id]/records/route.ts",
        "portal.records.documents",
        "GET",
        null,
      ],
    ];
    for (const [path, method, verb, body] of cases) {
      erp(method, "FORBIDDEN", 403, "Needs the secret capability xyz.abc");
      const mod = (await modules[path]()) as Record<
        string,
        (r: Request, c: typeof ctx) => Promise<Response>
      >;
      const res = await mod[verb](
        verb === "POST" ? json(body) : new Request("https://p.test/x"),
        ctx,
      );
      expect(res.status, path).toBe(403);
      expect(await res.text(), path).not.toMatch(/secret capability|xyz\.abc/);
    }
  });

  it("TC-ADM-008-04 the ERP's refusal of a write is never turned into a success", async () => {
    signedIn();
    erp("portal.masters.save_diet_template", "FORBIDDEN", 403);
    const { POST } = (await modules[
      "/src/app/api/masters/diet-templates/route.ts"
    ]()) as {
      POST: (r: Request) => Promise<Response>;
    };
    const res = await POST(
      json({
        name: "T",
        calories: 1600,
        protein: 90,
        carbohydrate: 180,
        fat: 50,
        fibre: 25,
      }),
    );
    expect(res.status).toBe(403);
    expect((await res.json()).success).toBe(false);
  });
});
