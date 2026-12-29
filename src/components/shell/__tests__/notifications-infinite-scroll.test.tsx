import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import useNotifications from "@/hooks/use-notifications";
import NotificationsPanel from "@/components/shell/notifications-panel";
import type { AppNotification, NotificationsApi } from "@/lib/notifications";

type Callback = (entries: { isIntersecting: boolean }[]) => void;
let observers: { cb: Callback; node: Element; disconnected: boolean }[] = [];

class FakeObserver {
  private entry: { cb: Callback; node: Element; disconnected: boolean } | null =
    null;
  constructor(private cb: Callback) {}
  observe(node: Element) {
    this.entry = { cb: this.cb, node, disconnected: false };
    observers.push(this.entry);
  }
  disconnect() {
    if (this.entry) this.entry.disconnected = true;
  }
  unobserve() {}
}

/** The newest still-connected observer reports the end of the list as visible. */
const scrollToEnd = () =>
  act(async () => {
    const live = observers.filter((o) => !o.disconnected).at(-1);
    live?.cb([{ isIntersecting: true }]);
  });

beforeEach(() => {
  observers = [];
  vi.stubGlobal("IntersectionObserver", FakeObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const row = (n: number): AppNotification => ({
  id: `n${n}`,
  type: "patient",
  title: `Title ${n}`,
  description: `Description ${n}`,
  createdAt: new Date(
    Date.UTC(2026, 11, 28, 12, 0, 0) - n * 60_000,
  ).toISOString(),
  read: false,
  target: { id: "FXO-1" },
});
const rows = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => row(from + i));

function Harness({ api }: { api: NotificationsApi }) {
  const state = useNotifications(api, 60_000);
  return (
    <NotificationsPanel
      onNavigate={vi.fn()}
      onOpenChange={vi.fn()}
      open
      state={state}
    />
  );
}

describe("TC-END-028-10 infinite scroll in the notifications panel", () => {
  it("TC-END-028-10 loads the next page when the end of the list comes into view, once per page, with no repeats", async () => {
    const list = vi
      .fn()
      .mockResolvedValueOnce({ items: rows(1, 3), hasMore: true })
      .mockResolvedValueOnce({ items: rows(3, 5), hasMore: false });
    renderWithProviders(
      <Harness api={{ list, markRead: vi.fn(async () => undefined) }} />,
    );
    await screen.findByText("Title 1");
    expect(list).toHaveBeenCalledTimes(1);
    // No button while scrolling can do the job.
    expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();

    await scrollToEnd();
    await screen.findByText("Title 5");
    expect(list).toHaveBeenCalledTimes(2);
    expect(list.mock.calls[1][0]).toMatchObject({
      before: rows(3, 3)[0].createdAt,
    });
    // The ERP sends the `before` row again: still one row for it.
    expect(screen.getAllByText("Title 3")).toHaveLength(1);
    // Last page: nothing more to watch.
    await waitFor(() =>
      expect(observers.every((o) => o.disconnected)).toBe(true),
    );
  });

  it("TC-END-028-10 a failed page stops the automatic loading and offers Load more to try again", async () => {
    const list = vi
      .fn()
      .mockResolvedValueOnce({ items: rows(1, 3), hasMore: true })
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValueOnce({ items: rows(3, 4), hasMore: false });
    renderWithProviders(
      <Harness api={{ list, markRead: vi.fn(async () => undefined) }} />,
    );
    await screen.findByText("Title 1");
    await scrollToEnd();
    const retry = await screen.findByRole("button", { name: "Load more" });
    expect(list).toHaveBeenCalledTimes(2);
    // Scrolling again does not hammer the failing call.
    await scrollToEnd();
    expect(list).toHaveBeenCalledTimes(2);
    await act(async () => retry.click());
    await screen.findByText("Title 4");
    expect(list).toHaveBeenCalledTimes(3);
  });

  it("TC-END-028-10 without IntersectionObserver the Load more button is shown instead", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    // `in` is true for an undefined value: remove the property to model an old browser.
    delete (window as unknown as Record<string, unknown>).IntersectionObserver;
    const list = vi
      .fn()
      .mockResolvedValue({ items: rows(1, 2), hasMore: true });
    renderWithProviders(
      <Harness api={{ list, markRead: vi.fn(async () => undefined) }} />,
    );
    expect(
      await screen.findByRole("button", { name: "Load more" }),
    ).toBeTruthy();
  });
});
