import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import PortalShell from "@/components/shell/portal-shell";
import { RouteForbidden } from "@/components/shell/route-states";
import { adminNav } from "@/nav/admin";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));

afterEach(() => {
  cleanup();
  navigation.reset("/home");
  vi.clearAllMocks();
});

const ALL = [...new Set(adminNav.flatMap((i) => i.capability ?? []))];
const user = (capabilities: string[]) => ({
  name: "Front Desk",
  role: "admin" as const,
  capabilities,
  clinics: [{ name: "Clinic A", city: "Surat" }],
});
const sidebarLinks = () =>
  within(screen.getAllByRole("navigation")[0])
    .getAllByRole("link")
    .map((a) => a.textContent);

describe("ADM-005 Admin menu in the shell", () => {
  it("TC-ADM-005-09 the sidebar draws only what the capabilities allow", () => {
    renderWithProviders(
      <PortalShell onLogout={() => undefined} user={user(ALL)}>
        <p>x</p>
      </PortalShell>,
    );
    expect(sidebarLinks()).toContain("Personal trainers");
    cleanup();
    renderWithProviders(
      <PortalShell onLogout={() => undefined} user={user(["patient.view"])}>
        <p>x</p>
      </PortalShell>,
    );
    expect(sidebarLinks()).toEqual(
      expect.arrayContaining(["Today", "Patients"]),
    );
    expect(sidebarLinks()).not.toContain("Appointments");
    expect(screen.queryByText("Scheduling")).toBeNull();
  });

  it("TC-ADM-005-10 the forbidden state says ERR_FORBIDDEN", () => {
    renderWithProviders(<RouteForbidden />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "You don't have access to this.",
    );
  });
});
