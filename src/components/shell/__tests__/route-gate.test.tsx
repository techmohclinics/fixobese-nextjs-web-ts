import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";

const requireRoute = vi.fn();
vi.mock("@/lib/auth/route-access", () => ({
  requireRoute: (...a: unknown[]) => requireRoute(...a),
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const gate = async (
  route = "/patients",
  children: React.ReactNode | (() => React.ReactNode) = <p>secret</p>,
) => {
  const { default: RouteGate } = await import("@/components/shell/route-gate");
  return RouteGate({ route, children: children as never });
};

describe("RouteGate", () => {
  it("TC-FND-012-28 allowed: shows the content and passes the session to a function child", async () => {
    requireRoute.mockResolvedValue({
      me: { id: "m" },
      portals: ["admin"],
      exists: true,
      allowed: true,
    });
    renderWithProviders(<>{await gate()}</>);
    expect(requireRoute).toHaveBeenCalledWith("/patients");
    expect(screen.getByText("secret")).toBeVisible();
    cleanup();
    const seen = vi.fn(() => <p>fn</p>);
    renderWithProviders(<>{await gate("/patients", seen)}</>);
    expect(seen).toHaveBeenCalledWith({ me: { id: "m" }, portals: ["admin"] });
  });

  it("TC-FND-012-29 not allowed: the forbidden state, and the content is never rendered", async () => {
    requireRoute.mockResolvedValue({
      me: {},
      portals: ["dietitian"],
      exists: true,
      allowed: false,
    });
    const children = vi.fn(() => <p>secret</p>);
    renderWithProviders(<>{await gate("/prescribe", children)}</>);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "You don't have access to this.",
    );
    expect(screen.queryByText("secret")).toBeNull();
    expect(children).not.toHaveBeenCalled();
  });

  it("TC-FND-012-30 a URL no menu owns is not found", async () => {
    requireRoute.mockResolvedValue({
      me: {},
      portals: ["admin"],
      exists: false,
      allowed: false,
    });
    await expect(gate("/nothing")).rejects.toThrow("NEXT_NOT_FOUND");
    void render;
  });
});
