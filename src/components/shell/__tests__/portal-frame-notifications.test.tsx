import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import PortalFrame from "@/components/shell/portal-frame";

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
const list = vi.fn();
const markRead = vi.fn(async () => undefined);
vi.mock("@/lib/notifications-client", () => ({
  notificationsApi: {
    list: (...args: unknown[]) => list(...args),
    markRead: (...args: unknown[]) => markRead(...(args as [])),
  },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const user = {
  name: "Riya Shah",
  role: "admin" as const,
  clinics: [{ name: "Surat", city: "" }],
};

describe("TC-FND-014-15 bell and panel wired in the portal frame", () => {
  it("TC-FND-014-15 shows the unread dot, opens the panel, opens the visit and marks it read", async () => {
    navigation.reset("/admin");
    list.mockResolvedValue({
      hasMore: false,
      items: [
        {
          id: "N2",
          type: "appointment",
          target: { id: "APT-7" },
          title: "Visit moved",
          description: "Rohan Desai moved to 11:00",
          createdAt: "2026-12-14T09:00:00.000Z",
          read: false,
        },
      ],
    });
    const u = userEvent.setup();
    renderWithProviders(
      <PortalFrame user={user}>
        <p>content</p>
      </PortalFrame>,
    );
    await waitFor(() => expect(screen.getByTestId("bell-dot")).toBeVisible());
    await u.click(screen.getByRole("button", { name: /notifications/i }));
    await u.click(await screen.findByRole("button", { name: /Visit moved/ }));
    expect(markRead).toHaveBeenCalledWith("N2");
    expect(navigation.url).toContain("/admin/appointments/APT-7");
  });
});
