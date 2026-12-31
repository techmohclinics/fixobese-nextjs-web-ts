// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { mapIssueFields } from "@/lib/prescribing/erp-issue";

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

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const send = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://p.test/x", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
const input = {
  startDate: "2026-12-15",
  note: "Review in 4 weeks",
  rows: [
    {
      medication: "Semaglutide",
      strength: "0.5 mg",
      dosage: "Once weekly",
      duration: "4 weeks",
      weeklyDay: "Monday",
      whenToTake: "Any time",
      changeType: "Start",
    },
  ],
};
const issue = () => import("@/app/api/patients/[id]/prescriptions/issue/route");

describe("END-029 prescription issue adapter", () => {
  it("TC-END-029-01 sends the ERP body with the path patient and returns a trimmed result", async () => {
    let body: Record<string, unknown> = {};
    let key: string | null = null;
    server.use(
      http.post(`${V1}portal.prescriptions.issue`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        key = request.headers.get("idempotency-key");
        return HttpResponse.json({
          data: {
            prescription: "a1b2",
            rx_number: "RX-2026-0042",
            issued_on: "2026-12-15",
            pdf: { file: "f1", file_name: "RX-2026-0042.pdf" },
            extra: "ignored",
          },
        });
      }),
    );
    const { POST } = await issue();
    const res = await POST(
      send(
        { ...input, patient: "FXO-0004", clinic: "C" },
        { "Idempotency-Key": "k1" },
      ),
      ctx("FXO-0001"),
    );
    expect((await res.json()).data).toEqual({
      id: "a1b2",
      rxNumber: "RX-2026-0042",
      issuedOn: "2026-12-15",
      fileName: "RX-2026-0042.pdf",
    });
    expect(key).toBe("k1");
    expect(body.patient).toBe("FXO-0001");
    expect(body).not.toHaveProperty("clinic");
    expect((body.rows as Record<string, unknown>[])[0]).toMatchObject({
      dosage_form: null,
      weekly_day: "Monday",
      change_type: "Start",
    });
  });

  it("TC-END-029-03 refuses a call without an idempotency key and does not reach the ERP", async () => {
    let called = false;
    server.use(
      http.post(`${V1}portal.prescriptions.issue`, () => {
        called = true;
        return HttpResponse.json({ data: {} });
      }),
    );
    const { POST } = await issue();
    const res = await POST(send(input), ctx("FXO-0001"));
    expect(res.status).toBe(400);
    expect(called).toBe(false);
  });

  it("TC-END-029-02 rule failures come back as 422 with fields keyed by row", async () => {
    server.use(
      http.post(`${V1}portal.prescriptions.issue`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "x",
              fields: {
                "lines.0.dosage_form": "Choose a dosage form from the list.",
                "rows.1.instructions": "Too long.",
                start_date: "Start Date is mandatory.",
                lines: "Add at least one medicine.",
              },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const { POST } = await issue();
    const res = await POST(
      send(input, { "Idempotency-Key": "k" }),
      ctx("FXO-0001"),
    );
    expect(res.status).toBe(422);
    expect((await res.json()).error.details.fields).toEqual({
      "rows.0.dosageForm": "Choose a dosage form from the list.",
      "rows.1.instructions": "Too long.",
      startDate: "Start Date is mandatory.",
      rows: "Add at least one medicine.",
    });
  });

  it("TC-END-029-02 maps scope, not-a-doctor and idempotency errors to stable codes", async () => {
    const cases: [string, number, string, number][] = [
      ["OUT_OF_SCOPE", 403, "not_found", 404],
      ["FORBIDDEN", 403, "not_a_doctor", 403],
      ["IDEMPOTENCY_KEY_REUSED", 409, "idempotency_key_reused", 409],
      ["REQUEST_IN_PROGRESS", 409, "request_in_progress", 409],
    ];
    const { POST } = await issue();
    for (const [erp, erpStatus, code, status] of cases) {
      server.use(
        http.post(`${V1}portal.prescriptions.issue`, () =>
          HttpResponse.json(
            { error: { code: erp, message: "raw text" } },
            { status: erpStatus },
          ),
        ),
      );
      const res = await POST(
        send(input, { "Idempotency-Key": "k" }),
        ctx("FXO-0001"),
      );
      expect(res.status).toBe(status);
      const text = await res.text();
      expect(JSON.parse(text).error.code).toBe(code);
      expect(text).not.toContain("raw text");
    }
  });

  it("TC-END-029-01 a malformed ERP result is a 503, not a half-shown success", async () => {
    server.use(
      http.post(`${V1}portal.prescriptions.issue`, () =>
        HttpResponse.json({ data: { prescription: "a" } }),
      ),
    );
    const { POST } = await issue();
    const res = await POST(
      send(input, { "Idempotency-Key": "k" }),
      ctx("FXO-0001"),
    );
    expect(res.status).toBe(503);
  });

  it("TC-END-029-01 an input with more than 30 rows or an unknown change type is rejected before the ERP", async () => {
    const { POST } = await issue();
    const rows = Array.from({ length: 31 }, () => input.rows[0]);
    expect(
      (
        await POST(
          send({ ...input, rows }, { "Idempotency-Key": "k" }),
          ctx("FXO-0001"),
        )
      ).status,
    ).toBe(400);
    const bad = {
      ...input,
      rows: [{ ...input.rows[0], changeType: "Double" }],
    };
    expect(
      (await POST(send(bad, { "Idempotency-Key": "k" }), ctx("FXO-0001")))
        .status,
    ).toBe(400);
  });

  it("TC-END-029-01 attachment step returns link, exact headers and ticket", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post(
        `${V1}portal.prescriptions.attachment_upload`,
        async ({ request }) => {
          sent = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({
            data: {
              upload_url: "https://storage.test/u",
              upload_expires_in: 300,
              method: "PUT",
              headers: { "Content-Type": "application/pdf" },
              ticket: "tk",
              ticket_expires_in: 3600,
            },
          });
        },
      ),
    );
    const { POST } =
      await import("@/app/api/patients/[id]/prescriptions/attachment/route");
    const res = await POST(
      send({ fileName: "lab.pdf", size: 1200 }),
      ctx("FXO-0001"),
    );
    expect(sent).toEqual({
      patient: "FXO-0001",
      file_name: "lab.pdf",
      size: 1200,
    });
    expect((await res.json()).data).toEqual({
      uploadUrl: "https://storage.test/u",
      headers: { "Content-Type": "application/pdf" },
      ticket: "tk",
      uploadExpiresIn: 300,
    });
  });

  it("TC-END-029-02 field keys from both ERP checks map to the same row", () => {
    expect(
      mapIssueFields({
        "lines.2.stop_reason": "a",
        "rows.2.stop_reason_other": "b",
      }),
    ).toEqual({ "rows.2.stopReason": "a", "rows.2.stopReasonOther": "b" });
  });
});
