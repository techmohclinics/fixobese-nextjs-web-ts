import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/lib/api/client";

afterEach(() => vi.unstubAllGlobals());

const failure = (code: string, status = 401) =>
  new Response(JSON.stringify({ success: false, error: { code } }), {
    status,
    headers: { "content-type": "application/json" },
  });
const ok = () =>
  new Response(JSON.stringify({ success: true, data: { ok: true } }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });

describe("FND-011 refresh token refused", () => {
  it("TC-FND-011-23 one retry follows a refresh_invalid, in case another tab just refreshed; success then passes through", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(failure("refresh_invalid"))
      .mockResolvedValueOnce(ok());
    vi.stubGlobal("fetch", fetchMock);
    const result = await apiRequest<{ ok: boolean }>("/api/patients/x");
    expect(result.data.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("TC-FND-011-24 a second refresh_invalid fails the call and signs the browser out so no stale cookie stays", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) =>
      String(input).includes("/api/auth/logout")
        ? ok()
        : failure("refresh_invalid"),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(apiRequest("/api/patients/x")).rejects.toMatchObject({
      status: 401,
      code: "refresh_invalid",
    });
    const urls = fetchMock.mock.calls.map((c) => String(c[0]));
    expect(urls.filter((u) => u.includes("/api/patients/x"))).toHaveLength(2);
    expect(urls.some((u) => u.includes("/api/auth/logout"))).toBe(true);
  });

  it("TC-FND-011-25 other 401 codes are not retried", async () => {
    const fetchMock = vi.fn().mockResolvedValue(failure("session_expired"));
    vi.stubGlobal("fetch", fetchMock);
    await expect(apiRequest("/api/patients/x")).rejects.toMatchObject({
      status: 401,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
