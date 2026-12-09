import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { z } from "zod";
import { apiRequest } from "@/lib/api/client";
import { buildListParams } from "@/lib/api/pagination";
import {
  AppError,
  errorToLabelKey,
  APP_ERROR_KINDS,
} from "@/lib/errors/app-error";
import useApiRequest from "@/hooks/use-api-request";
import { UI_LABEL } from "@/constants/uiLabels";
import { server } from "@/test/msw/server";
import { advanceMs, freezeClock, restoreClock } from "@/test/fixtures/clock";
import labelsJson from "../../../public/ui-labels-en.json";

const ORIGIN = "http://localhost:3000";
const json = (
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
const failure = (code = "x") => ({ success: false, error: { code } });

afterEach(() => {
  restoreClock();
  vi.unstubAllGlobals();
});

describe("TC-FND-001-01 typed success", () => {
  it("TC-FND-001-01 returns schema-valid data", async () => {
    server.use(
      http.get(`${ORIGIN}/api/thing`, () =>
        HttpResponse.json({ success: true, data: { name: "a" } }),
      ),
    );
    const res = await apiRequest<{ name: string }>("/api/thing", {
      schema: z.object({ name: z.string() }),
    });
    expect(res.data.name).toBe("a");
  });
});

describe("TC-FND-001-02 status mapping", () => {
  const table: Array<[number, string]> = [
    [400, "validation"],
    [401, "unauthenticated"],
    [403, "forbidden"],
    [404, "not_found"],
    [409, "conflict"],
    [410, "expired"],
    [422, "validation"],
    [423, "locked"],
    [429, "rate_limited"],
    [500, "server"],
    [502, "server"],
    [503, "server"],
  ];
  it.each(table)("TC-FND-001-02 HTTP %i maps to %s", async (status, kind) => {
    server.use(
      http.post(`${ORIGIN}/api/thing`, () =>
        HttpResponse.json(failure(), { status }),
      ),
    );
    await expect(apiRequest("/api/thing", { body: {} })).rejects.toMatchObject({
      kind,
      status,
    });
  });
});

describe("TC-FND-001-03 no raw backend text", () => {
  it("TC-FND-001-03 an ERPNext 500 never leaks traceback or password text", async () => {
    vi.resetModules();
    vi.stubEnv("ERPNEXT_BASE_URL", "https://erpnext.fixobese.test");
    vi.stubEnv("ERPNEXT_API_KEY", "svc-key-123");
    vi.stubEnv("ERPNEXT_API_SECRET", "svc-secret-456");
    server.use(
      http.get("https://erpnext.fixobese.test/api/method/x", () =>
        HttpResponse.json(
          { exc: "Traceback ... password=abc" },
          { status: 500 },
        ),
      ),
    );
    const { erpNextRequest } = await import("@/lib/erpnext/client");
    const error = (await erpNextRequest("/api/method/x").catch(
      (e) => e,
    )) as AppError;
    expect(error.name).toBe("AppError");
    expect(error.kind).toBe("server");
    const serialised = JSON.stringify(error.toJSON()) + error.message;
    expect(serialised).not.toMatch(/Traceback|password|exc/);
    vi.unstubAllEnvs();
  });
});

describe("TC-FND-001-04 schema mismatch", () => {
  it("TC-FND-001-04 missing challengeId fails as server/invalid_response", async () => {
    server.use(
      http.post(`${ORIGIN}/api/auth/sign-in`, () =>
        HttpResponse.json({
          success: true,
          data: { status: "verification_required" },
        }),
      ),
    );
    const schema = z.object({
      status: z.literal("verification_required"),
      challengeId: z.string().min(1),
    });
    await expect(
      apiRequest("/api/auth/sign-in", { body: {}, schema }),
    ).rejects.toMatchObject({ kind: "server", code: "invalid_response" });
  });
});

describe("TC-FND-001-05 timeout", () => {
  it("TC-FND-001-05 rejects with kind timeout and aborts once", async () => {
    freezeClock();
    const abortSpy = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: unknown, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener("abort", () => {
              abortSpy();
              reject(new DOMException("aborted", "AbortError"));
            });
          }),
      ),
    );
    const pending = apiRequest("/api/slow", { method: "POST", body: {} }).catch(
      (e) => e,
    );
    await vi.advanceTimersByTimeAsync(15_001);
    expect(await pending).toMatchObject({ kind: "timeout" });
    expect(abortSpy).toHaveBeenCalledTimes(1);
  });

  it("TC-FND-001-05 a caller abort stays an AbortError, not a timeout", async () => {
    const controller = new AbortController();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_u: unknown, init: RequestInit) =>
          new Promise((_r, reject) =>
            init.signal?.addEventListener("abort", () =>
              reject(new DOMException("aborted", "AbortError")),
            ),
          ),
      ),
    );
    const pending = apiRequest("/api/slow", {
      signal: controller.signal,
    }).catch((e) => e);
    controller.abort();
    expect((await pending).name).toBe("AbortError");
  });
});

describe("TC-FND-001-06 useApiRequest", () => {
  it("TC-FND-001-06 shows the latest request and is not stuck loading on success", async () => {
    server.use(
      http.get(`${ORIGIN}/api/a`, async () => {
        await new Promise((r) => setTimeout(r, 40));
        return HttpResponse.json({
          success: true,
          data: "A",
          message: "msg-a",
        });
      }),
      http.get(`${ORIGIN}/api/b`, () =>
        HttpResponse.json({ success: true, data: "B", message: "msg-b" }),
      ),
    );
    const { result } = renderHook(() => useApiRequest());
    let a!: Promise<unknown>;
    let b!: Promise<unknown>;
    act(() => {
      a = result.current.execute("/api/a");
      b = result.current.execute("/api/b");
    });
    await act(async () => {
      await Promise.all([a, b]);
    });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.successMessage).toBe("msg-b");
  });
});

describe("TC-FND-001-07..09 retry policy", () => {
  beforeEach(() => freezeClock());

  it("TC-FND-001-07 GET 503, 503, 200 retries with 300/900 ms back-off", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(failure(), 503))
      .mockResolvedValueOnce(json(failure(), 503))
      .mockResolvedValueOnce(json({ success: true, data: 1 }));
    vi.stubGlobal("fetch", fetchMock);
    const promise = apiRequest<number>("/api/r");
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(299);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(900);
    expect((await promise).data).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("TC-FND-001-08 POST without an idempotency key never retries", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("down"));
    vi.stubGlobal("fetch", fetchMock);
    await expect(apiRequest("/api/p", { body: {} })).rejects.toMatchObject({
      kind: "network",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("TC-FND-001-08 4xx never retries, even for GET", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(failure(), 404));
    vi.stubGlobal("fetch", fetchMock);
    await expect(apiRequest("/api/g")).rejects.toMatchObject({
      kind: "not_found",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("TC-FND-001-09 idempotent POST retries 429 Retry-After 2 but not 30", async () => {
    const retried = vi
      .fn()
      .mockResolvedValueOnce(json(failure(), 429, { "Retry-After": "2" }))
      .mockResolvedValueOnce(json({ success: true, data: "ok" }));
    vi.stubGlobal("fetch", retried);
    const p1 = apiRequest("/api/i", { body: {}, idempotent: true });
    await vi.advanceTimersByTimeAsync(2000);
    expect((await p1).data).toBe("ok");
    expect(retried).toHaveBeenCalledTimes(2);

    const notRetried = vi
      .fn()
      .mockResolvedValue(json(failure(), 429, { "Retry-After": "30" }));
    vi.stubGlobal("fetch", notRetried);
    await expect(
      apiRequest("/api/i", { body: {}, idempotent: true }),
    ).rejects.toMatchObject({ kind: "rate_limited", retryAfterSeconds: 30 });
    expect(notRetried).toHaveBeenCalledTimes(1);
    advanceMs(0);
  });
});

describe("TC-FND-001-10 pagination", () => {
  it("TC-FND-001-10 rejects page size 50 before any network call, accepts 2500", () => {
    expect(() => buildListParams(1, 50)).toThrow(AppError);
    expect(buildListParams(1, 2500)).toEqual({ page: 1, pageSize: 2500 });
  });
});

describe("TC-FND-001-11 sign-in route regression", () => {
  it("TC-FND-001-11 ERPNext 500 text becomes unavailable/503 with no ERPNext text", async () => {
    vi.resetModules();
    vi.stubEnv("ERPNEXT_BASE_URL", "https://erpnext.fixobese.test");
    vi.stubEnv("ERPNEXT_API_KEY", "svc-key-123");
    vi.stubEnv("ERPNEXT_API_SECRET", "svc-secret-456");
    server.use(
      http.post(
        "https://erpnext.fixobese.test/api/method/fixobese.api.v1.auth.staff_login",
        () => new HttpResponse("INTERNAL TRACE secret-stack", { status: 500 }),
      ),
    );
    const { POST } = await import("@/app/api/auth/sign-in/route");
    const res = await POST(
      new Request(`${ORIGIN}/api/auth/sign-in`, {
        method: "POST",
        body: JSON.stringify({
          email: "a@fixobese.test",
          password: "abcdef12",
          portal: "dietitian",
        }),
      }),
    );
    expect(res.status).toBe(503);
    const text = await res.text();
    expect(JSON.parse(text).error.code).toBe("unavailable");
    expect(text).not.toMatch(/TRACE|secret-stack/);
    vi.unstubAllEnvs();
  });
});

describe("TC-FND-001-12 logging", () => {
  it("TC-FND-001-12 failure logs carry request id/status/kind but no body, header or cookie", async () => {
    vi.resetModules();
    vi.stubEnv("ERPNEXT_BASE_URL", "https://erpnext.fixobese.test");
    vi.stubEnv("ERPNEXT_API_KEY", "svc-key-123");
    vi.stubEnv("ERPNEXT_API_SECRET", "svc-secret-456");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    server.use(
      http.post("https://erpnext.fixobese.test/api/method/x", () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );
    const { erpNextRequest } = await import("@/lib/erpnext/client");
    await erpNextRequest("/api/method/x", {
      body: { password: "Passw0rd1" },
      requestId: "req-1",
    }).catch(() => undefined);
    const logged = JSON.stringify(warn.mock.calls);
    expect(logged).toContain("req-1");
    expect(logged).toContain("500");
    expect(logged).not.toMatch(/Passw0rd1|svc-secret-456|svc-key-123|token /);
    warn.mockRestore();
    vi.unstubAllEnvs();
  });
});

describe("TC-FND-001-13 error to label key", () => {
  it("TC-FND-001-13 each kind maps to its ERR_* key; unknown values to ERR_UNKNOWN", () => {
    for (const kind of APP_ERROR_KINDS) {
      expect(errorToLabelKey(new AppError({ kind }))).toBe(
        `ERR_${kind.toUpperCase()}`,
      );
    }
    expect(errorToLabelKey(new Error("x"))).toBe("ERR_UNKNOWN");
  });
});

describe("TC-FND-001-LBL", () => {
  it("TC-FND-001-LBL every ERR_* key exists in constant and JSON", () => {
    for (const kind of APP_ERROR_KINDS) {
      const key = `ERR_${kind.toUpperCase()}`;
      expect(UI_LABEL).toHaveProperty(key);
      expect(labelsJson).toHaveProperty(key);
    }
  });
});
