import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/lib/api/client";
import { resetSessionEnd, sessionEnd } from "@/lib/api/session-end";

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

  describe("one redirect when the session is over", () => {
    afterEach(() => {
      window.history.pushState(null, "", "/");
      vi.restoreAllMocks();
    });
    const arrange = () => {
      resetSessionEnd();
      window.history.pushState(null, "", "/patients");
      const spy = vi
        .spyOn(sessionEnd, "go")
        .mockImplementation(() => undefined);
      spy.mockClear();
      return spy;
    };
    const callWith = async (code: string, status = 401) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(failure(code, status)));
      await expect(apiRequest("/api/patients/x")).rejects.toBeDefined();
    };

    it("TC-FND-011-27 an idle or expired session sends the browser to sign-in with the matching reason", async () => {
      const go = arrange();
      await callWith("session_idle");
      expect(go).toHaveBeenCalledWith("/?reason=timeout");
      const again = arrange();
      await callWith("session_expired");
      expect(again).toHaveBeenCalledWith("/?reason=session");
    });

    it("TC-FND-011-28 a deactivated account is signed out with its own message", async () => {
      const go = arrange();
      await callWith("account_deactivated", 403);
      expect(go).toHaveBeenCalledWith("/?reason=deactivated");
    });

    it("TC-FND-011-29 several failing calls and tampered cookies cause one redirect, and other errors cause none", async () => {
      const go = arrange();
      vi.stubGlobal(
        "fetch",
        vi.fn().mockImplementation(async () => failure("unauthenticated")),
      );
      await Promise.allSettled([
        apiRequest("/api/a"),
        apiRequest("/api/b"),
        apiRequest("/api/c"),
      ]);
      expect(go).toHaveBeenCalledTimes(1);
      const quiet = arrange();
      await callWith("forbidden", 403);
      await callWith("not_found", 404);
      expect(quiet).not.toHaveBeenCalled();
    });

    it("TC-FND-011-30 the sign-in screen and the auth routes are left to handle their own errors", async () => {
      const go = arrange();
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(failure("unauthenticated")),
      );
      await expect(apiRequest("/api/auth/verify")).rejects.toBeDefined();
      window.history.pushState(null, "", "/");
      await callWith("session_idle");
      expect(go).not.toHaveBeenCalled();
    });
  });
});
