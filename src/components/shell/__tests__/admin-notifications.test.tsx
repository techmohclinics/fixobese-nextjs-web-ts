import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { renderWithProviders } from "@/test/render";
import { UI_LABEL } from "@/constants/uiLabels";
import {
  ADMIN_NOTIFICATION_TITLE_KEYS,
  resolveNotificationTarget,
  targetFromErpLink,
  type AppNotification,
  type NotificationsApi,
} from "@/lib/notifications";
import useNotifications from "@/hooks/use-notifications";
import NotificationsPanel from "@/components/shell/notifications-panel";

afterEach(cleanup);

const row = (
  id: string,
  title: string,
  extra: Partial<AppNotification> = {},
): AppNotification => ({
  id,
  type: "none",
  title,
  description: `About ${id}`,
  createdAt: "2026-12-08T03:00:00.000Z",
  read: false,
  ...extra,
});

function Panel({
  items,
  api,
  onNavigate = vi.fn(),
}: {
  items: AppNotification[];
  api?: NotificationsApi;
  onNavigate?: (href: string) => void;
}) {
  const state = useNotifications(
    api ?? {
      list: async () => ({ items, hasMore: false }),
      markRead: async () => undefined,
    },
    60_000,
  );
  return (
    <NotificationsPanel
      now={() => new Date("2026-12-08T06:30:00.000Z")}
      onNavigate={onNavigate}
      onOpenChange={vi.fn()}
      open
      role="admin"
      state={state}
    />
  );
}

describe("ADM-048 Admin notification mapping", () => {
  it("TC-ADM-048-01 rows with no link show the mapped title, have no destination and can be marked read", async () => {
    const markRead = vi.fn(async () => undefined);
    const onNavigate = vi.fn();
    renderWithProviders(
      <Panel
        api={{
          list: async () => ({
            items: [
              row("a", "New patient signed up"),
              row("b", "Assessment submitted"),
            ],
            hasMore: false,
          }),
          markRead,
        }}
        items={[]}
        onNavigate={onNavigate}
      />,
    );
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole("button", {
        name: new RegExp(UI_LABEL.ADMIN_NOTIF_TITLE_NEW_PATIENT),
      }),
    );
    expect(markRead).toHaveBeenCalledWith("a");
    expect(onNavigate).not.toHaveBeenCalled();
    expect(
      screen.getByText(UI_LABEL.ADMIN_NOTIF_TITLE_ASSESSMENT_SUBMITTED),
    ).toBeTruthy();
  });

  it("TC-ADM-048-02 an appointment link opens the Admin route and a counselling link opens the list", async () => {
    const onNavigate = vi.fn();
    renderWithProviders(
      <Panel
        items={[
          row("a", "Visit moved", {
            ...targetFromErpLink("/appointments/APT-7"),
          }),
          row("b", "New call-back request", {
            ...targetFromErpLink("/counselling-sessions"),
          }),
        ]}
        onNavigate={onNavigate}
      />,
    );
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole("button", {
        name: new RegExp(UI_LABEL.ADMIN_NOTIF_TITLE_VISIT_MOVED),
      }),
    );
    expect(onNavigate).toHaveBeenLastCalledWith("/appointments/APT-7");
    await user.click(
      screen.getByRole("button", {
        name: new RegExp(UI_LABEL.ADMIN_NOTIF_TITLE_CALLBACK),
      }),
    );
    expect(onNavigate).toHaveBeenLastCalledWith("/counselling-sessions");
  });

  it("TC-ADM-048-03 a link that is not one of the two known shapes opens nothing", () => {
    for (const link of [
      "/x",
      "https://evil.test/appointments/1",
      "/appointments/../..",
      "/appointments/..",
      "/appointments/.",
      "//evil.test",
      "/appointments/1/extra",
    ]) {
      const t = targetFromErpLink(link);
      expect(resolveNotificationTarget(row("z", "t", t), "admin")).toBeNull();
    }
  });

  it("TC-ADM-048-04 a title the portal does not know gets the generic title and the description stays plain text", async () => {
    renderWithProviders(
      <Panel
        items={[
          row("a", "<b>Surprise</b>", { description: "<img src=x> text" }),
        ]}
      />,
    );
    expect(
      await screen.findByText(UI_LABEL.ADMIN_NOTIF_TITLE_UNKNOWN),
    ).toBeTruthy();
    expect(screen.getByText("<img src=x> text")).toBeTruthy();
    expect(screen.queryByText(/Surprise/)).toBeNull();
    expect(document.querySelector("img")).toBeNull();
  });

  it("TC-ADM-048-07 no row is invented for the events the ERP has no title for", async () => {
    renderWithProviders(<Panel items={[row("a", "New visit")]} />);
    await screen.findByText(UI_LABEL.ADMIN_NOTIF_TITLE_NEW_VISIT);
    await waitFor(() =>
      expect(screen.getAllByRole("listitem")).toHaveLength(1),
    );
    expect(screen.queryByText(/Invited|stalled/i)).toBeNull();
  });

  it("TC-ADM-048-LBL every mapped title has a label whose English text is the ERP title", () => {
    for (const [erp, key] of Object.entries(ADMIN_NOTIFICATION_TITLE_KEYS))
      expect(UI_LABEL[key]).toBe(erp);
    expect(UI_LABEL.ADMIN_NOTIF_TITLE_UNKNOWN).toBe("New notification");
  });

  it("TC-HRD-003-01 the Admin panel with mapped, unknown, read and unread rows has no axe violations", async () => {
    renderWithProviders(
      <Panel
        items={[
          row("a", "Visit cancelled", targetFromErpLink("/appointments/A1")),
          row("b", "Something else", { read: true }),
        ]}
      />,
    );
    const dialog = await screen.findByRole("dialog");
    await screen.findByText(UI_LABEL.ADMIN_NOTIF_TITLE_VISIT_CANCELLED);
    expect(
      await axe(dialog, {
        rules: {
          region: { enabled: false },
          "color-contrast": { enabled: false },
        },
      }),
    ).toHaveNoViolations();
  });
});
