import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { axe } from "vitest-axe";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { server } from "@/test/msw/server";
import IdleWarning from "@/components/shell/idle-warning";
import {
  IDLE_LIMIT_SECONDS,
  IDLE_WARNING_SECONDS,
  idleState,
  markActivity,
} from "@/lib/idle";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));

const ORIGIN = "http://localhost:3000";
const minutesAgo = (m: number) => Date.now() - m * 60_000;

beforeEach(() => navigation.reset("/dietitian"));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("TC-FND-011-21 idle clock", () => {
  it("TC-FND-011-21 warns in the last 5 minutes and expires at 30", () => {
    const now = Date.now();
    expect(idleState(now - 24 * 60_000, now).warn).toBe(false);
    const warn = idleState(now - 26 * 60_000, now);
    expect(warn).toMatchObject({ warn: true, expired: false });
    expect(warn.secondsLeft).toBeLessThanOrEqual(IDLE_WARNING_SECONDS);
    expect(idleState(now - IDLE_LIMIT_SECONDS * 1000, now).expired).toBe(true);
  });
});

describe("TC-FND-011-22 idle warning dialog", () => {
  it("TC-FND-011-22 shows the countdown, and Stay signed in makes one real call and closes it", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let calls = 0;
    server.use(
      http.get(`${ORIGIN}/api/auth/session`, () => {
        calls += 1;
        return HttpResponse.json({ success: true, data: { me: {} } });
      }),
    );
    markActivity(minutesAgo(26));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderWithProviders(<IdleWarning />);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(1500);
    });
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent(/signed out in [34]:\d\d/);
    expect(await axe(dialog)).toHaveNoViolations();
    await user.click(screen.getByRole("button", { name: "Stay signed in" }));
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(calls).toBe(1);
  });

  it("TC-FND-011-23 goes to sign-in with the timeout reason when the session has ended", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    server.use(
      http.get(`${ORIGIN}/api/auth/session`, () =>
        HttpResponse.json(
          { success: false, error: { code: "session_idle" } },
          { status: 401 },
        ),
      ),
    );
    markActivity(minutesAgo(31));
    renderWithProviders(<IdleWarning />);
    await act(async () => {
      vi.advanceTimersByTime(1500);
    });
    await waitFor(() => expect(navigation.url).toBe("/?reason=timeout"));
  });
});
