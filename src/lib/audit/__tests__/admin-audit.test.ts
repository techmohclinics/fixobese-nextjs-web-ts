// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { UI_LABEL } from "@/constants/uiLabels";
import { adminEventText } from "@/lib/audit/admin-events";
import { createAudit, type AuditSink } from "@/lib/audit/record";
import type { LabelTranslator } from "@/types";

const BASE = "https://erp.fixobese.test";
const V1 = `${BASE}/api/method/fixobese.api.v1.`;
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined),
  }),
}));
vi.mock("server-only", () => ({}));
const written: unknown[] = [];
vi.mock("@/lib/audit/record", async (orig) => {
  const real = await orig<typeof import("@/lib/audit/record")>();
  const sink: AuditSink = { write: async (e) => void written.push(e) };
  return { ...real, audit: real.createAudit(sink) };
});
const server = setupServer();
beforeEach(() => {
  server.listen();
  vi.resetModules();
  written.length = 0;
  vi.stubEnv("ERPNEXT_BASE_URL", BASE);
  jar.set("fixobese_access", "fxa_SECRET_TOKEN");
  jar.set("fixobese_refresh", "fxr_1");
});
afterEach(() => {
  server.resetHandlers();
  server.close();
  vi.unstubAllEnvs();
});

const me = {
  user: {
    id: "kavita@fixobese.in",
    email: "kavita@fixobese.in",
    full_name: "Kavita",
  },
  roles: [{ id: "FX Clinic Admin", label: "Clinic Admin" }],
  clinics: [],
  capabilities: [],
};
const refuse = (code: string, status: number) =>
  HttpResponse.json({ error: { code, message: "ERP text" } }, { status });
const serveMe = () =>
  server.use(
    http.get(`${V1}portal.me.get`, () => HttpResponse.json({ data: me })),
  );

describe("ADM-049 portal-side audit of refused calls", () => {
  it("TC-ADM-049-01 a refused call is audited as denied with user, role, endpoint and record id only", async () => {
    serveMe();
    server.use(
      http.post(`${V1}portal.records.rename`, () => refuse("FORBIDDEN", 403)),
    );
    const { staffCall } = await import("@/lib/auth/staff-call");
    await expect(
      staffCall("portal.records.rename", {
        document: "doc1",
        name: "SECRET-BODY-TEXT",
      }),
    ).rejects.toBeTruthy();
    expect(written).toHaveLength(1);
    const e = written[0] as Record<string, unknown> & {
      record: { id: string };
    };
    expect(e).toMatchObject({
      actor: "kavita@fixobese.in",
      role: "FX Clinic Admin",
      action: "portal.records.rename",
      outcome: "denied",
    });
    expect(e.record.id).toBe("document:doc1");
    expect(e.timestamp).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
    const text = JSON.stringify(e);
    expect(text).not.toContain("SECRET-BODY-TEXT");
    expect(text).not.toContain("SECRET_TOKEN");
    expect(text).not.toContain("ERP text");
  });

  it("TC-ADM-049-01 an out-of-scope patient is audited too, but other errors are not", async () => {
    serveMe();
    server.use(
      http.get(`${V1}portal.patient.overview`, () =>
        refuse("OUT_OF_SCOPE", 403),
      ),
      http.get(`${V1}portal.medicines.summary`, () =>
        refuse("VALIDATION_ERROR", 422),
      ),
    );
    const { staffCall } = await import("@/lib/auth/staff-call");
    await expect(
      staffCall("portal.patient.overview", undefined, {
        http: "GET",
        query: { patient: "FXO-9" },
      }),
    ).rejects.toBeTruthy();
    expect(written).toHaveLength(1);
    expect((written[0] as { record: { id: string } }).record.id).toBe(
      "patient:FXO-9",
    );
    await expect(
      staffCall("portal.medicines.summary", undefined, { http: "GET" }),
    ).rejects.toBeTruthy();
    expect(written).toHaveLength(1);
  });

  it("TC-ADM-049-01 the answer to the browser is unchanged when the audit cannot be written", async () => {
    server.use(
      http.get(`${V1}portal.me.get`, () => refuse("INTERNAL_ERROR", 500)),
    );
    server.use(
      http.post(`${V1}portal.records.rename`, () => refuse("FORBIDDEN", 403)),
    );
    const { staffCall } = await import("@/lib/auth/staff-call");
    const err = await staffCall("portal.records.rename", {
      document: "d",
    }).catch((e) => e);
    expect(err).toMatchObject({ code: "FORBIDDEN" });
    expect(written).toHaveLength(0);
  });
});

describe("ADM-049 audit helper and activity words", () => {
  it("TC-ADM-049-06 passwords, OTPs, tokens and signed links in the details never reach the entry", async () => {
    const events: unknown[] = [];
    const audit = createAudit({ write: async (e) => void events.push(e) });
    await audit.record({
      actor: "u",
      role: "r",
      action: "x",
      recordType: "Patient",
      recordId: "FXO-1",
      outcome: "denied",
      meta: {
        password: "CANARY-PW",
        otp: "CANARY-OTP",
        access_token: "CANARY-TOKEN",
        refresh_token: "CANARY-REFRESH",
        url: "https://s3.test/x?X-Amz-Signature=CANARY-SIG",
        headers: { Authorization: "Bearer CANARY-AUTH" },
      },
    });
    const text = JSON.stringify(events);
    for (const c of [
      "CANARY-PW",
      "CANARY-OTP",
      "CANARY-TOKEN",
      "CANARY-REFRESH",
      "CANARY-AUTH",
    ])
      expect(text, c).not.toContain(c);
  });

  const t = ((key: string, values?: Record<string, string | number>) =>
    (UI_LABEL as Record<string, string>)[key].replace(/\{(\w+)\}/g, (_, k) =>
      String(values?.[k] ?? ""),
    )) as unknown as LabelTranslator;
  it("TC-ADM-049-05 each Admin event type has its words and an unknown type reads Updated the record", () => {
    expect(adminEventText({ type: "app_link_sent", patient: "Asha" }, t)).toBe(
      "Sent the app link to Asha by WhatsApp",
    );
    expect(
      adminEventText({ type: "patient_created", patient: "Asha" }, t),
    ).toBe("Added patient Asha");
    expect(
      adminEventText({ type: "assessment_sections", sections: "6, 7" }, t),
    ).toBe("Updated assessment sections: 6, 7");
    expect(adminEventText({ type: "profile_changed" }, t)).toBe(
      "Changed personal details",
    );
    expect(
      adminEventText(
        { type: "set_active", patient: "Asha", state: "inactive" },
        t,
      ),
    ).toBe("Marked Asha inactive");
    expect(adminEventText({ type: "something_new" }, t)).toBe(
      "Updated the record",
    );
  });
});
