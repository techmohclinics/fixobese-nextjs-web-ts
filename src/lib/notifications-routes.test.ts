// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import {
  resolveNotificationTarget,
  targetFromErpLink,
} from "@/lib/notifications";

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
  jar.clear();
  jar.set("fixobese_access", "fxa_1");
  jar.set("fixobese_refresh", "fxr_1");
});
afterEach(() => {
  server.resetHandlers();
  server.close();
  vi.unstubAllEnvs();
});

const erpPage = {
  data: {
    cursor: "2026-12-14T09:00:00.000Z",
    has_more: true,
    unread_count: 3,
    notifications: [
      {
        id: "N2",
        title: "Visit moved",
        description: "Rohan Desai moved to 11:00",
        link: "/appointments/APT-7",
        read: false,
        created: "2026-12-14T09:00:00.000Z",
      },
      {
        id: "N1",
        title: "Lab values entered",
        description: null,
        link: null,
        read: true,
        created: "2026-12-13T09:00:00.000Z",
      },
    ],
  },
};

describe("TC-FND-014-09 notification list route (portal.notifications.list)", () => {
  it("TC-FND-014-09 sends limit and before, maps rows and keeps the ERP text out of the type", async () => {
    let seen = "";
    server.use(
      http.get(`${V1}portal.notifications.list`, ({ request }) => {
        seen = new URL(request.url).search;
        expect(request.headers.get("authorization")).toBe("Bearer fxa_1");
        return HttpResponse.json(erpPage);
      }),
    );
    const { GET } = await import("@/app/api/notifications/route");
    const res = await GET(
      new Request(
        "https://portal.test/api/notifications?limit=50&before=2026-12-13T08:00:00.000Z",
      ),
    );
    expect(res.status).toBe(200);
    expect(seen).toContain("limit=50");
    expect(seen).toContain("before=2026-12-13T08");
    const body = await res.json();
    expect(body.data.hasMore).toBe(true);
    expect(body.data.unreadCount).toBe(3);
    expect(body.data.items[0]).toMatchObject({
      id: "N2",
      type: "appointment",
      target: { id: "APT-7" },
      read: false,
      createdAt: "2026-12-14T09:00:00.000Z",
    });
    expect(body.data.items[1]).toMatchObject({
      id: "N1",
      type: "none",
      description: "",
    });
  });

  it("TC-FND-014-10 refuses a page of one (the ERP repeats the boundary row) and a bad limit", async () => {
    const { GET } = await import("@/app/api/notifications/route");
    const res = await GET(
      new Request("https://portal.test/api/notifications?limit=1"),
    );
    expect(res.status).toBe(422);
  });

  it("TC-FND-014-11 an ended session clears the cookies and answers 401", async () => {
    server.use(
      http.get(`${V1}portal.notifications.list`, () =>
        HttpResponse.json(
          { error: { code: "UNAUTHENTICATED", message: "x" } },
          { status: 401 },
        ),
      ),
      http.post(`${V1}auth.refresh`, () =>
        HttpResponse.json(
          { error: { code: "SESSION_IDLE", message: "x" } },
          { status: 401 },
        ),
      ),
    );
    const { GET } = await import("@/app/api/notifications/route");
    const res = await GET(new Request("https://portal.test/api/notifications"));
    expect(res.status).toBe(401);
    expect(res.headers.get("set-cookie") ?? "").toMatch(/fixobese_access=;/);
  });
});

describe("TC-FND-014-12 mark read route (portal.notifications.mark_read)", () => {
  it("TC-FND-014-12 posts the ids and returns the unread count; rejects an empty list", async () => {
    let body: unknown;
    server.use(
      http.post(`${V1}portal.notifications.mark_read`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ data: { unread_count: 2 } });
      }),
    );
    const { POST } = await import("@/app/api/notifications/read/route");
    const ok = await POST(
      new Request("https://portal.test/api/notifications/read", {
        method: "POST",
        body: JSON.stringify({ ids: ["N2"] }),
      }),
    );
    expect(body).toEqual({ ids: ["N2"] });
    expect((await ok.json()).data.unreadCount).toBe(2);
    const bad = await POST(
      new Request("https://portal.test/api/notifications/read", {
        method: "POST",
        body: JSON.stringify({ ids: [] }),
      }),
    );
    expect(bad.status).toBe(422);
  });
});

describe("TC-FND-014-13 link to target", () => {
  it("TC-FND-014-13 maps the two ERP link shapes; anything else does not navigate", () => {
    expect(targetFromErpLink("/appointments/APT-7")).toEqual({
      type: "appointment",
      target: { id: "APT-7" },
    });
    expect(targetFromErpLink("/counselling-sessions").type).toBe(
      "counselling_sessions",
    );
    expect(targetFromErpLink("/patients/FXO-0012")).toEqual({
      type: "patient",
      target: { id: "FXO-0012" },
    });
    expect(targetFromErpLink("/patients/FXO-0012?tab=medicines")).toEqual({
      type: "patient_medicines",
      target: { id: "FXO-0012" },
    });
    expect(targetFromErpLink("/patients/FXO-0012?tab=x").type).toBe("unknown");
    expect(targetFromErpLink("/patients/..").type).toBe("unknown");
    expect(targetFromErpLink(null).type).toBe("none");
    expect(targetFromErpLink("https://evil.test/x").type).toBe("unknown");
  });

  it("TC-FND-014-15 patient notices open the patient, and prescriptions the Medicines tab (guide v5 W6)", () => {
    const n = (link: string) =>
      ({
        id: "N",
        title: "",
        description: "",
        createdAt: "",
        read: false,
        ...targetFromErpLink(link),
      }) as never;
    expect(
      resolveNotificationTarget(n("/patients/FXO-0012"), "endocrinologist"),
    ).toBe("/patients/FXO-0012");
    expect(
      resolveNotificationTarget(
        n("/patients/FXO-0012?tab=medicines"),
        "endocrinologist",
      ),
    ).toBe("/patients/FXO-0012?tab=medicines");
  });

  it("TC-FND-014-14 opens the right screen for each portal, or nothing", () => {
    const visit = {
      id: "N",
      title: "",
      description: "",
      createdAt: "",
      read: false,
      ...targetFromErpLink("/appointments/APT-7"),
    } as never;
    expect(resolveNotificationTarget(visit, "admin")).toBe(
      "/appointments/APT-7",
    );
    expect(resolveNotificationTarget(visit, "endocrinologist")).toBe(
      "/consultations",
    );
    expect(resolveNotificationTarget(visit, "personal_trainer")).toBeNull();
  });
});
