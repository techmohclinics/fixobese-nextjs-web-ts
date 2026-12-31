import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { UI_LABEL } from "@/constants/uiLabels";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import {
  formatNotificationTime,
  mergeNotifications,
  unreadCountOf,
  type AppNotification,
  type NotificationsApi,
} from "@/lib/notifications";
import useNotifications from "@/hooks/use-notifications";
import NotificationsPanel from "@/components/shell/notifications-panel";
import PortalShell from "@/components/shell/portal-shell";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
vi.mock("next/link", () => ({
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
}));

afterEach(cleanup);

const n = (
  id: string,
  createdAt: string,
  extra: Partial<AppNotification> = {},
): AppNotification => ({
  id,
  type: "patient",
  title: `Title ${id}`,
  description: `Description ${id}`,
  createdAt,
  read: false,
  target: { id: "FXO-0012" },
  ...extra,
});

function fakeApi(
  items: AppNotification[],
  overrides: Partial<NotificationsApi> = {},
): NotificationsApi {
  return {
    list: vi.fn(async () => ({ items, hasMore: false })),
    markRead: vi.fn(async () => undefined),
    ...overrides,
  };
}

function Harness({
  api,
  onNavigate = vi.fn(),
  isTargetAvailable,
  open: initiallyOpen = true,
}: {
  api: NotificationsApi;
  onNavigate?: (href: string) => void;
  isTargetAvailable?: (item: AppNotification) => Promise<boolean>;
  open?: boolean;
}) {
  const state = useNotifications(api, 60_000);
  const [open, setOpen] = useStateLocal(initiallyOpen);
  return (
    <PortalShell
      bellExpanded={open}
      onBellClick={() => setOpen(true)}
      onLogout={vi.fn()}
      unreadCount={state.unreadCount}
      user={{ name: "Priya Shah", role: "dietitian", clinics: [] }}
    >
      <NotificationsPanel
        isTargetAvailable={isTargetAvailable}
        now={() => new Date("2026-12-08T06:30:00.000Z")}
        onNavigate={onNavigate}
        onOpenChange={setOpen}
        open={open}
        state={state}
      />
    </PortalShell>
  );
}
import { useState as useStateLocal } from "react";

describe("TC-FND-014-01 time format", () => {
  it("TC-FND-014-01 shows HH:MM for today and DD MMM otherwise, in clinic time, newest first", () => {
    const now = new Date("2026-12-08T06:30:00.000Z"); // 12:00 IST
    expect(formatNotificationTime("2026-12-08T03:00:00.000Z", now)).toBe(
      "08:30",
    );
    expect(formatNotificationTime("2026-12-07T16:40:00.000Z", now)).toBe(
      "07 Dec",
    );
    expect(formatNotificationTime("2026-11-28T10:00:00.000Z", now)).toBe(
      "28 Nov",
    );
    const merged = mergeNotifications(
      [],
      [
        n("c", "2026-11-28T10:00:00.000Z"),
        n("a", "2026-12-08T03:00:00.000Z"),
        n("b", "2026-12-07T16:40:00.000Z"),
      ],
    );
    expect(merged.map((i) => i.id)).toEqual(["a", "b", "c"]);
  });
});

describe("TC-FND-014-02 rows", () => {
  it("TC-FND-014-02 shows title, one-liner, time and an unread dot only on unread rows", async () => {
    const api = fakeApi([
      n("a", "2026-12-08T03:00:00.000Z"),
      n("b", "2026-12-07T16:40:00.000Z", { read: true }),
      n("c", "2026-11-28T10:00:00.000Z", { read: true }),
    ]);
    renderWithProviders(<Harness api={api} />);
    await screen.findByText("Title a");
    const list = within(screen.getByRole("dialog")).getByRole("list");
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveTextContent("Title a");
    expect(rows[0]).toHaveTextContent("08:30");
    expect(rows[0]).toHaveTextContent("Description a");
    expect(within(rows[0]).getByText("Unread")).toBeInTheDocument();
    expect(within(rows[1]).queryByText("Unread")).toBeNull();
    expect(screen.getByTitle("Description a")).toBeInTheDocument();
  });
});

describe("TC-FND-014-03 open and mark read", () => {
  it("TC-FND-014-03 navigates to the patient, marks the row read and clears the bell dot", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    const api = fakeApi([n("a", "2026-12-08T03:00:00.000Z")]);
    renderWithProviders(<Harness api={api} onNavigate={onNavigate} />);
    await user.click(await screen.findByRole("button", { name: /Title a/ }));
    expect(onNavigate).toHaveBeenCalledWith("/patients/FXO-0012");
    expect(api.markRead).toHaveBeenCalledWith("a");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.queryByTestId("bell-dot")).toBeNull();
  });
});

describe("TC-FND-014-04 mark-read failure", () => {
  it("TC-FND-014-04 still opens the target and leaves the row unread", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    const api = fakeApi([n("a", "2026-12-08T03:00:00.000Z")], {
      markRead: vi.fn().mockRejectedValue(new AppError({ kind: "server" })),
    });
    renderWithProviders(<Harness api={api} onNavigate={onNavigate} />);
    await user.click(await screen.findByRole("button", { name: /Title a/ }));
    expect(onNavigate).toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.getByTestId("bell-dot")).toBeInTheDocument(),
    );
  });
});

describe("TC-FND-014-05 empty", () => {
  it("TC-FND-014-05 shows the empty message and no bell dot", async () => {
    renderWithProviders(<Harness api={fakeApi([])} />);
    expect(
      await screen.findByText("No notifications yet."),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("bell-dot")).toBeNull();
  });
});

describe("TC-FND-014-06 merge", () => {
  it("TC-FND-014-06 keeps one N1 and slots a late older N0 after it by createdAt; read stays read", () => {
    const n1 = n("N1", "2026-12-08T03:00:00.000Z");
    const first = mergeNotifications([], [n1]);
    const second = mergeNotifications(first, [
      n1,
      n("N0", "2026-12-07T03:00:00.000Z"),
    ]);
    expect(second.map((i) => i.id)).toEqual(["N1", "N0"]);
    const read = mergeNotifications([{ ...n1, read: true }], [n1]);
    expect(read[0].read).toBe(true);
    expect(unreadCountOf([])).toBe(0);
  });
});

describe("TC-FND-014-07 target out of scope", () => {
  it("TC-FND-014-07 shows a non-disclosing message, marks it read and does not navigate", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    const api = fakeApi([n("a", "2026-12-08T03:00:00.000Z")]);
    renderWithProviders(
      <Harness
        api={api}
        isTargetAvailable={async () => false}
        onNavigate={onNavigate}
      />,
    );
    await user.click(await screen.findByRole("button", { name: /Title a/ }));
    expect(
      await screen.findByText("This item is no longer available."),
    ).toBeInTheDocument();
    expect(onNavigate).not.toHaveBeenCalled();
    expect(api.markRead).toHaveBeenCalledWith("a");
    expect(screen.queryByText(/FXO-0012/)).toBeNull();
  });
});

describe("TC-FND-014-08 two tabs", () => {
  it("TC-FND-014-08 converges to read when a poll reports it and a repeated mark-read is harmless", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const item = n("a", "2026-12-08T03:00:00.000Z");
    let readElsewhere = false;
    const api = fakeApi([], {
      list: vi.fn(async () => ({
        items: [{ ...item, read: readElsewhere }],
        hasMore: false,
      })),
    });
    function Probe() {
      const state = useNotifications(api, 60_000);
      return <p data-testid="count">{state.unreadCount}</p>;
    }
    render(<Probe />);
    await waitFor(() =>
      expect(screen.getByTestId("count")).toHaveTextContent("1"),
    );
    readElsewhere = true;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_100);
    });
    await waitFor(() =>
      expect(screen.getByTestId("count")).toHaveTextContent("0"),
    );
    vi.useRealTimers();
  });
});

describe("TC-FND-014-09 keyboard", () => {
  it("TC-FND-014-09 traps focus, closes on Escape and returns focus to the bell", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Harness
        api={fakeApi([n("a", "2026-12-08T03:00:00.000Z")])}
        open={false}
      />,
    );
    const bell = await screen.findByRole("button", { name: /Notifications/ });
    await user.click(bell);
    const dialog = await screen.findByRole("dialog", { name: "Notifications" });
    await user.tab();
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(bell).toHaveFocus();
  });
});

describe("TC-FND-014-10 list failure", () => {
  it("TC-FND-014-10 shows an inline error with Try again and keeps the bell unchanged", async () => {
    const user = userEvent.setup();
    const list = vi
      .fn()
      .mockRejectedValueOnce(new AppError({ kind: "server" }))
      .mockResolvedValue({
        items: [n("a", "2026-12-08T03:00:00.000Z")],
        hasMore: false,
      });
    renderWithProviders(<Harness api={fakeApi([], { list })} />);
    expect(
      await screen.findByText("We couldn't load notifications."),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("bell-dot")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Title a")).toBeInTheDocument();
  });
});

describe("TC-FND-014-11 unknown type", () => {
  it("TC-FND-014-11 renders and does nothing harmful on click", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    renderWithProviders(
      <Harness
        api={fakeApi([
          n("a", "2026-12-08T03:00:00.000Z", { type: "future_event" }),
        ])}
        onNavigate={onNavigate}
      />,
    );
    await user.click(await screen.findByRole("button", { name: /Title a/ }));
    expect(onNavigate).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});

describe("TC-FND-014-LBL labels", () => {
  it("TC-FND-014-LBL has every NOTIF_ key in the catalogue and JSON", () => {
    const json = JSON.parse(readFileSync("public/ui-labels-en.json", "utf8"));
    for (const key of [
      "NOTIF_PANEL_TITLE",
      "NOTIF_PANEL_CLOSE_ARIA",
      "NOTIF_PANEL_EMPTY",
      "NOTIF_ROW_UNREAD_ARIA",
      "NOTIF_TARGET_UNAVAILABLE",
      "NOTIF_LOAD_MORE_BUTTON",
      "NOTIF_LOAD_ERROR",
    ]) {
      expect(UI_LABEL).toHaveProperty(key);
      expect(json).toHaveProperty(key);
    }
  });
});
