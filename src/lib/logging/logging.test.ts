// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

vi.mock("server-only", () => ({}));
const BASE = "https://erp.fixobese.test";
const server = setupServer();
const SENTINELS = [
  "Passw0rd1",
  "123456",
  "RESET-SENTINEL",
  "INVITE-SENTINEL",
  "Test Patient Alpha",
  "NOTE-SENTINEL",
  "%PDF-SENTINEL",
];

let lines: string[] = [];
beforeEach(() => {
  server.listen();
  lines = [];
  for (const m of ["info", "warn", "error", "log"] as const)
    vi.spyOn(console, m).mockImplementation((...a: unknown[]) => {
      lines.push(
        a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" "),
      );
    });
  vi.resetModules();
  vi.stubEnv("ERPNEXT_BASE_URL", BASE);
});
afterEach(() => {
  server.resetHandlers();
  server.close();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("HRD-006 structured logs", () => {
  it("TC-HRD-006-01 sentinel values sent to and echoed by the ERP never appear in any log line", async () => {
    server.use(
      http.post(`${BASE}/api/method/fixobese.api.v1.auth.staff_login`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message:
                "Bad value Passw0rd1 for Test Patient Alpha NOTE-SENTINEL",
              fields: { note: "NOTE-SENTINEL" },
            },
          },
          { status: 422 },
        ),
      ),
      http.post(
        `${BASE}/api/method/fixobese.api.v1.portal.records.upload`,
        () => HttpResponse.json({ data: { ok: true } }),
      ),
    );
    const { createV1Client } = await import("@/lib/erp/v1-client");
    const erp = createV1Client(BASE);
    await erp({
      method: "auth.staff_login",
      body: { email: "a@b.test", password: "Passw0rd1", otp: "123456" },
    }).catch(() => undefined);
    await erp({
      method: "portal.records.upload",
      body: {
        patient_name: "Test Patient Alpha",
        file: "%PDF-SENTINEL",
        reset_token: "RESET-SENTINEL",
        invite_token: "INVITE-SENTINEL",
      },
      query: { token: "RESET-SENTINEL" },
      accessToken: "fxa_secret",
    });
    const { safeLog } = await import("@/lib/security/redact");
    safeLog.error("denied", {
      password: "Passw0rd1",
      otp: "123456",
      note: { token: "RESET-SENTINEL" },
    });
    const text = lines.join("\n");
    expect(lines.length).toBeGreaterThan(1);
    for (const s of SENTINELS) expect(text).not.toContain(s);
    expect(text).not.toContain("fxa_secret");
  });

  it("TC-HRD-006-02 each ERP call writes one JSON line with request id, method, status and duration, and nothing else of the request", async () => {
    server.use(
      http.get(`${BASE}/api/method/fixobese.api.v1.portal.patients.list`, () =>
        HttpResponse.json({ data: { rows: [{ name: "Test Patient Alpha" }] } }),
      ),
    );
    const { createV1Client } = await import("@/lib/erp/v1-client");
    await createV1Client(BASE)({
      method: "portal.patients.list",
      http: "GET",
      query: { search: "Alpha" },
      accessToken: "fxa_secret",
    });
    const calls = lines
      .map((l) => JSON.parse(l))
      .filter((l) => l.event === "erp_call");
    expect(calls).toHaveLength(1);
    expect(Object.keys(calls[0]).sort()).toEqual(
      [
        "durationMs",
        "event",
        "level",
        "method",
        "requestId",
        "status",
        "ts",
      ].sort(),
    );
    expect(calls[0]).toMatchObject({
      method: "portal.patients.list",
      status: 200,
      level: "info",
    });
    expect(new Date(calls[0].ts).toISOString()).toBe(calls[0].ts);
    expect(lines.join("")).not.toMatch(
      /Alpha|fxa_secret|Authorization|Cookie/i,
    );
  });

  it("TC-HRD-006-02 a log call cannot write an object body, a header or a long value", async () => {
    const { logEvent, opaqueId } = await import("@/lib/logging/log");
    logEvent("warn", "x", {
      body: { a: 1 } as never,
      authorization: "Bearer abc",
      cookie: "c=1",
      long: "y".repeat(500),
      user: opaqueId("staff@fixobese.test"),
    });
    const line = JSON.parse(lines[0]);
    expect(line.body).toBeUndefined();
    expect(line.authorization).toBe("[redacted]");
    expect(line.cookie).toBe("[redacted]");
    expect(line.long.length).toBeLessThan(210);
    expect(line.user).toMatch(/^[0-9a-f]{12}$/);
    expect(lines[0]).not.toContain("staff@fixobese.test");
  });
});

describe("HRD-006 health endpoint", () => {
  it("TC-HRD-006-03 answers 200 with component statuses when the ERP answers", async () => {
    server.use(
      http.get(`${BASE}/api/method/ping`, () =>
        HttpResponse.json({ message: "pong" }),
      ),
    );
    const { GET } = await import("@/app/api/health/route");
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      status: "ok",
      components: { app: "up", labels: "up", erp: "up" },
    });
  });

  it("TC-HRD-006-03 answers 503 when the ERP is down, with no host, secret or stack in the body", async () => {
    server.use(http.get(`${BASE}/api/method/ping`, () => HttpResponse.error()));
    vi.stubEnv("ERPNEXT_API_SECRET", "SECRET-VALUE");
    const { GET } = await import("@/app/api/health/route");
    const res = await GET();
    const text = JSON.stringify(await res.json());
    expect(res.status).toBe(503);
    expect(text).toContain('"erp":"down"');
    expect(text).not.toMatch(
      /erp\.fixobese\.test|SECRET-VALUE|at \w+ \(|node_modules/,
    );
  });

  it("TC-HRD-006-03 gives up on a hung ERP after about two seconds", async () => {
    server.use(
      http.get(`${BASE}/api/method/ping`, async () => {
        await new Promise((r) => setTimeout(r, 5000));
        return HttpResponse.json({});
      }),
    );
    const { GET } = await import("@/app/api/health/route");
    const t = Date.now();
    const res = await GET();
    expect(res.status).toBe(503);
    expect(Date.now() - t).toBeLessThan(3500);
  }, 10000);
});

describe("HRD-006 client error reports", () => {
  it("TC-HRD-006-05 a report keeps the error name and route pattern, and drops the token, form value, message and IDs", async () => {
    const { buildClientReport } = await import("@/lib/logging/client-report");
    const error = new TypeError(
      "Passw0rd1 is not valid for Test Patient Alpha",
    );
    error.stack = `TypeError: Passw0rd1 is not valid\n    at submit (https://portal.test/_next/static/chunks/app.js?token=RESET-SENTINEL:10:5)\n    at run (https://portal.test/_next/static/chunks/page.js:1:2)`;
    const report = buildClientReport(
      error,
      "/reset-password?token=RESET-SENTINEL",
    );
    expect(report.name).toBe("TypeError");
    expect(report.route).toBe("/reset-password");
    const text = JSON.stringify(report);
    for (const s of SENTINELS) expect(text).not.toContain(s);
    expect(report.stack).toContain("app.js");
    expect(report.stack).not.toContain("https://");
    const { routePattern } = await import("@/lib/logging/log");
    expect(routePattern("/patients/FXO-0012/activity?date=2026-12-01")).toBe(
      "/patients/:id/activity",
    );
    expect(routePattern("/counselling-sessions")).toBe("/counselling-sessions");
    expect(routePattern("/appointments/HLC-APP-00012")).toBe(
      "/appointments/:id",
    );
  });

  it("TC-HRD-006-05 the report route logs only the cleaned fields, even when a client sends more", async () => {
    const { POST } = await import("@/app/api/client-errors/route");
    const res = await POST(
      new Request("https://p.test/api/client-errors", {
        method: "POST",
        body: JSON.stringify({
          name: "Error: Test Patient Alpha",
          route: "/patients/FXO-0012?token=RESET-SENTINEL",
          stack: "at x (https://p.test/a.js?token=RESET-SENTINEL:1:1)",
          message: "Passw0rd1",
        }),
      }),
    );
    expect(res.status).toBe(200);
    const line = lines.find((l) => l.includes("client_error"))!;
    for (const s of SENTINELS) expect(line).not.toContain(s);
    expect(JSON.parse(line).route).toBe("/patients/:id");
    expect(
      (
        await POST(
          new Request("https://p.test/x", {
            method: "POST",
            body: "x".repeat(7000),
          }),
        )
      ).status,
    ).toBe(413);
  });
});
