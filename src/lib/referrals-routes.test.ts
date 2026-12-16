// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

const BASE = "https://erp.fixobese.test";
const V1 = `${BASE}/api/method/fixobese.api.v1.portal.referrals.`;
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

describe("referrals routes (C24)", () => {
  it("TC-END-027-10 cards map Gym coach to the trainer, carry paging to the ERP and drop nothing else", async () => {
    let query = "";
    server.use(
      http.get(`${V1}cards`, ({ request }) => {
        query = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            page: 2,
            page_size: 20,
            total: 21,
            cards: [
              {
                patient: "P1",
                patient_name: "Asha",
                score: 57,
                band: "High",
                onboarding: { status: "Pending clinic", sections_done: 5 },
                top_domains: [
                  { number: 1, label: "Body & weight history", percent: 73 },
                ],
                refer_to: ["Dietitian", "Gym coach"],
              },
            ],
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/referrals/route");
    const body = await (
      await GET(new Request("https://p.test/x?page=2"))
    ).json();
    expect(query).toContain("page=2");
    expect(query).toContain("page_size=20");
    expect(body.data.cards[0]).toMatchObject({
      patientId: "P1",
      patientName: "Asha",
      score: 57,
      referTo: ["dietitian", "trainer"],
    });
    expect(
      (await GET(new Request("https://p.test/x?pageSize=51"))).status,
    ).toBe(422);
  });

  it("TC-END-027-11 save sends the ERP's names (Personal trainer is Gym coach), an empty list removes all, a patient out of care is 404", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(`${V1}save`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          data: {
            patient: "P1",
            refer_to: ["Gym coach"],
            referred_by_name: "Dr Shah",
            referred_at: "2026-12-16T05:30:12.481Z",
          },
        });
      }),
    );
    const { POST } = await import("@/app/api/referrals/route");
    const res = await POST(
      post({ patient: "P1", referTo: ["trainer", "trainer"] }),
    );
    expect(sent).toEqual({ patient: "P1", refer_to: ["Gym coach"] });
    expect((await res.json()).data).toEqual({
      patientId: "P1",
      referTo: ["trainer"],
      referredAt: "2026-12-16T05:30:12.481Z",
      referredBy: "Dr Shah",
    });
    await POST(post({ patient: "P1", referTo: [] }));
    expect(sent).toEqual({ patient: "P1", refer_to: [] });
    expect(
      (await POST(post({ patient: "P1", referTo: ["psychologist"] }))).status,
    ).toBe(400);
    server.use(
      http.post(`${V1}save`, () =>
        HttpResponse.json(
          { error: { code: "OUT_OF_SCOPE", message: "x" } },
          { status: 403 },
        ),
      ),
    );
    expect((await POST(post({ patient: "P9", referTo: [] }))).status).toBe(404);
  });
});
