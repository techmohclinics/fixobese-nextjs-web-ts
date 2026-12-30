// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

const BASE = "https://erp.fixobese.test";
const V1 = `${BASE}/api/method/fixobese.api.v1.portal.`;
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
const refuse = (code: string, status = 409) =>
  HttpResponse.json({ error: { code, message: "ERP text" } }, { status });
const post = (body: object, key?: string) =>
  new Request("http://x/api/scheduling/book", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: JSON.stringify(body),
  });
const BOOK = {
  patient: "FXO-1",
  clinic: "T1",
  practitioner: "DR-1",
  appointmentType: "FIRST",
  mode: "in_person",
  startsAt: "2026-12-21T04:30:00.000Z",
};

describe("ADM-059 to ADM-063 booking routes", () => {
  it("TC-ADM-063-09 book sends the fields and the browser's Idempotency-Key, and maps the answer including the paired visit", async () => {
    let sent: Record<string, unknown> = {};
    let key: string | null = null;
    server.use(
      http.post(`${V1}scheduling.book`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;
        key = request.headers.get("Idempotency-Key");
        return HttpResponse.json({
          data: {
            appointment: "APT-1",
            practitioner: { id: "DR-1", name: "Dr Meera Shah" },
            clinic: { id: "T1", name: "Fixobese Surat" },
            starts_at: BOOK.startsAt,
            mode: "online",
            paired: {
              appointment: "APT-2",
              practitioner: { id: "N-1", name: "Riya" },
              starts_at: "2026-12-21T05:00:00.000Z",
              mode: "online",
            },
          },
        });
      }),
    );
    const { POST } = await import("@/app/api/scheduling/book/route");
    const res = await POST(post({ ...BOOK, dietitianType: "DIET" }, "k-1"));
    expect(res.status).toBe(200);
    expect(key).toBe("k-1");
    expect(sent).toMatchObject({
      patient: "FXO-1",
      clinic: "T1",
      practitioner: "DR-1",
      appointment_type: "FIRST",
      mode: "in_person",
      starts_at: BOOK.startsAt,
      dietitian_type: "DIET",
    });
    const { data } = await res.json();
    expect(data).toMatchObject({
      id: "APT-1",
      practitioner: "Dr Meera Shah",
      clinic: "Fixobese Surat",
      online: true,
      paired: { id: "APT-2", practitioner: "Riya" },
    });
  });

  it("TC-ADM-063-10 book rejects a time that is not the ERP's UTC string and a missing field", async () => {
    const { POST } = await import("@/app/api/scheduling/book/route");
    expect(
      (await POST(post({ ...BOOK, startsAt: "2026-12-21 10:00" }))).status,
    ).toBe(400);
    expect((await POST(post({ ...BOOK, patient: "" }))).status).toBe(400);
  });

  it("TC-ADM-063-11 slot taken is a 409 code, a clinic out of scope is the same 404 as unknown", async () => {
    server.use(
      http.post(`${V1}scheduling.book`, async ({ request }) => {
        const b = (await request.json()) as { clinic: string };
        return b.clinic === "T9"
          ? refuse("OUT_OF_SCOPE", 403)
          : refuse("SLOT_TAKEN");
      }),
    );
    const { POST } = await import("@/app/api/scheduling/book/route");
    const taken = await POST(post(BOOK, "k"));
    expect(taken.status).toBe(409);
    expect((await taken.json()).error.code).toBe("slot_taken");
    expect((await POST(post({ ...BOOK, clinic: "T9" }, "k"))).status).toBe(404);
  });

  it("TC-ADM-059-07 practitioners are asked for the clinic and service and mapped; a missing endpoint is an error, never a guess", async () => {
    let asked = "";
    server.use(
      http.get(`${V1}scheduling.practitioners`, ({ request }) => {
        asked = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            practitioners: [
              {
                id: "DR-1",
                name: "Dr Meera Shah",
                service: "endocrinologist",
                service_label: "Endocrinologist",
                sees: ["in_person", "online"],
                next_free: "2026-12-21",
              },
            ],
          },
        });
      }),
    );
    const { GET } = await import("@/app/api/scheduling/practitioners/route");
    expect((await GET(new Request("http://x/a"))).status).toBe(422);
    expect(
      (await GET(new Request("http://x/a?clinic=T1&service=surgeon"))).status,
    ).toBe(422);
    const ok = await GET(
      new Request("http://x/a?clinic=T1&service=endocrinologist"),
    );
    expect(ok.status).toBe(200);
    expect(asked).toContain("clinic=T1");
    expect(asked).toContain("service=endocrinologist");
    expect((await ok.json()).data.practitioners[0]).toMatchObject({
      id: "DR-1",
      service: "endocrinologist",
      serviceLabel: "Endocrinologist",
      inPerson: true,
      online: true,
      nextFree: "2026-12-21",
    });

    server.use(
      http.get(`${V1}scheduling.practitioners`, () =>
        HttpResponse.json({ error: { code: "NOT_FOUND" } }, { status: 404 }),
      ),
    );
    expect(
      (await GET(new Request("http://x/a?clinic=T1&service=dietitian"))).status,
    ).toBeGreaterThanOrEqual(400);
  });

  it("TC-ADM-062-04 the dietitian preview passes the types and time and maps a null dietitian", async () => {
    let asked = "";
    server.use(
      http.get(`${V1}scheduling.dietitian_after`, ({ request }) => {
        asked = new URL(request.url).search;
        return HttpResponse.json({
          data: { dietitian: null, nutritionist: null, starts_at: null },
        });
      }),
    );
    const { GET } = await import("@/app/api/scheduling/dietitian-after/route");
    const q = new URLSearchParams({
      clinic: "T1",
      practitioner: "DR-1",
      type: "FIRST",
      dietitianType: "DIET",
      mode: "online",
      startsAt: BOOK.startsAt,
    });
    const res = await GET(new Request(`http://x/a?${q}`));
    expect(res.status).toBe(200);
    expect(asked).toContain("dietitian_type=DIET");
    expect(asked).toContain("appointment_type=FIRST");
    expect((await res.json()).data).toEqual({ name: null, startsAt: null });
    expect((await GET(new Request("http://x/a?clinic=T1"))).status).toBe(422);
  });

  it("TC-ADM-062-05 the preview names the dietitian from dietitian, or from nutritionist while the ERP still sends only that", async () => {
    const q = new URLSearchParams({
      clinic: "T1",
      practitioner: "DR-1",
      type: "FIRST",
      dietitianType: "DIET",
      mode: "online",
      startsAt: BOOK.startsAt,
    });
    const { GET } = await import("@/app/api/scheduling/dietitian-after/route");
    server.use(
      http.get(`${V1}scheduling.dietitian_after`, () =>
        HttpResponse.json({
          data: {
            dietitian: { id: "D1", name: "Hetal" },
            nutritionist: { id: "D1", name: "Hetal" },
            starts_at: "2026-12-21T05:00:00.000Z",
          },
        }),
      ),
    );
    expect(
      (await (await GET(new Request(`http://x/a?${q}`))).json()).data.name,
    ).toBe("Hetal");
    server.use(
      http.get(`${V1}scheduling.dietitian_after`, () =>
        HttpResponse.json({
          data: {
            nutritionist: { id: "D2", name: "Asha" },
            starts_at: "2026-12-21T05:00:00.000Z",
          },
        }),
      ),
    );
    expect(
      (await (await GET(new Request(`http://x/a?${q}`))).json()).data.name,
    ).toBe("Asha");
  });
});

describe("guide v5 W1 booking lists", () => {
  it("TC-ADM-059-08 practitioners forward the type, mode and patient; appointment types forward the service and map", async () => {
    let asked = "";
    let askedTypes = "";
    server.use(
      http.get(`${V1}scheduling.practitioners`, ({ request }) => {
        asked = new URL(request.url).search;
        return HttpResponse.json({ data: { practitioners: [] } });
      }),
      http.get(`${V1}scheduling.appointment_types`, ({ request }) => {
        askedTypes = new URL(request.url).search;
        return HttpResponse.json({
          data: {
            appointment_types: [
              {
                id: "FIRST",
                name: "First visit",
                minutes: 30,
                online_allowed: false,
                service: null,
                who_can_book: "clinic_only",
              },
            ],
          },
        });
      }),
    );
    const p = await import("@/app/api/scheduling/practitioners/route");
    const ok = await p.GET(
      new Request(
        "http://x/a?clinic=T1&service=gym_trainer&appointmentType=FIRST&mode=online&patient=FXO-1",
      ),
    );
    expect(ok.status).toBe(200);
    expect(asked).toContain("service=gym_trainer");
    expect(asked).toContain("appointment_type=FIRST");
    expect(asked).toContain("mode=online");
    expect(asked).toContain("patient=FXO-1");

    const t = await import("@/app/api/scheduling/appointment-types/route");
    const res = await t.GET(new Request("http://x/a?service=dietitian"));
    expect(askedTypes).toContain("service=dietitian");
    expect((await res.json()).data.appointmentTypes).toEqual([
      {
        id: "FIRST",
        name: "First visit",
        minutes: 30,
        onlineAllowed: false,
        service: null,
      },
    ]);
    expect(
      (await t.GET(new Request("http://x/a?service=surgeon"))).status,
    ).toBe(422);
  });
});
