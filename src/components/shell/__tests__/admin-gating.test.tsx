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
const requireRoute = vi.fn();
vi.mock("@/lib/auth/route-access", () => ({
  requireRoute: (...a: unknown[]) => requireRoute(...a),
}));
vi.mock("next/navigation", async () => ({
  ...(await import("@/test/mock-navigation")),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

afterEach(() => {
  cleanup();
  navigation.reset("/admin");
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
  it("TC-ADM-005-09 the sidebar draws only what the capabilities allow, with the Administration group for Super-admin", () => {
    renderWithProviders(
      <PortalShell onLogout={() => undefined} user={user(ALL)}>
        <p>x</p>
      </PortalShell>,
    );
    expect(sidebarLinks()).toContain("Staff & clinics");
    expect(sidebarLinks()).toContain("Personal trainers");
    expect(screen.getAllByText("Administration").length).toBeGreaterThan(0);
    cleanup();
    renderWithProviders(
      <PortalShell onLogout={() => undefined} user={user(["patient.view"])}>
        <p>x</p>
      </PortalShell>,
    );
    expect(sidebarLinks()).toEqual(
      expect.arrayContaining(["Today", "Patients"]),
    );
    expect(sidebarLinks()).not.toContain("Staff & clinics");
    expect(sidebarLinks()).not.toContain("Appointments");
    expect(screen.queryByText("Administration")).toBeNull();
    expect(screen.queryByText("Scheduling")).toBeNull();
  });

  it("TC-ADM-005-10 the forbidden state says ERR_FORBIDDEN", () => {
    renderWithProviders(<RouteForbidden />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "You don't have access to this.",
    );
  });

  it("TC-ADM-005-11 the catch-all route answers forbidden before anything else, 404 for a built-later screen the user may open", async () => {
    const { default: AdminRoute } = await import("@/app/admin/[...slug]/page");
    const item = adminNav.find((i) => i.id === "patients");
    requireRoute.mockResolvedValue({ me: {}, item, allowed: false });
    const out = await AdminRoute({
      params: Promise.resolve({ slug: ["patients"] }),
    });
    expect(requireRoute).toHaveBeenCalledWith("admin", "/admin/patients");
    renderWithProviders(out as React.ReactElement);
    expect(screen.getByRole("alert")).toBeVisible();
    cleanup();
    requireRoute.mockResolvedValue({ me: {}, item, allowed: true });
    await expect(
      AdminRoute({ params: Promise.resolve({ slug: ["patients"] }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
