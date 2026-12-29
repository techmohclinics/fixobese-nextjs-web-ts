import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import useClinicOpen from "@/hooks/use-clinic-open";
import { clinicOpenOf } from "@/lib/portal-user";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.useRealTimers();
});

const clinic = (over: object = {}) => ({
  id: "C1",
  name: "A",
  is_live: true,
  open_now: true,
  ...over,
});

describe("SHL clinic open or closed", () => {
  it("TC-FND-006-13 open_now decides, even for a live clinic; without it the live flag is used; unknown when neither is sent", () => {
    expect(
      clinicOpenOf({ clinics: [clinic({ open_now: false })] } as never),
    ).toBe(false);
    expect(
      clinicOpenOf({
        clinics: [clinic({ open_now: false }), clinic({ id: "C2" })],
      } as never),
    ).toBe(true);
    expect(
      clinicOpenOf({
        clinics: [clinic({ open_now: undefined, is_live: true })],
      } as never),
    ).toBe(true);
    expect(
      clinicOpenOf({
        clinics: [clinic({ open_now: undefined, is_live: false })],
      } as never),
    ).toBe(false);
    expect(
      clinicOpenOf({
        clinics: [clinic({ open_now: null, is_live: null })],
      } as never),
    ).toBeNull();
    expect(clinicOpenOf({ clinics: [] } as never)).toBeNull();
  });

  it("TC-FND-006-14 the profile card asks for me again when it opens (not within 30 seconds of the last answer), shows the new answer, and keeps the old one when the call fails", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-29T09:00:00Z"));
    request.mockResolvedValue({
      data: { me: { clinics: [clinic({ open_now: false })] } },
    });
    const { result, rerender } = renderHook(
      ({ open }) => useClinicOpen(true, open),
      { initialProps: { open: false } },
    );
    expect(result.current).toBe(true);
    vi.setSystemTime(new Date("2026-12-29T09:01:00Z"));
    rerender({ open: true });
    await waitFor(() => expect(result.current).toBe(false));
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith("/api/auth/session");

    // Closing and opening again straight away does not ask again.
    rerender({ open: false });
    rerender({ open: true });
    await new Promise((r) => setTimeout(r, 20));
    expect(request).toHaveBeenCalledTimes(1);

    // A later open that fails keeps what is shown.
    vi.setSystemTime(new Date("2026-12-29T09:05:00Z"));
    request.mockRejectedValue(new Error("offline"));
    rerender({ open: false });
    rerender({ open: true });
    await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
    expect(result.current).toBe(false);
  });
});
