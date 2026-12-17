import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import Drawer from "@/components/ui/drawer";

afterEach(cleanup);

describe("drawer outside the shell element (responsive fix)", () => {
  it("TC-HRD-003-11 a themed drawer carries the portal theme so its colours resolve, and a plain one does not", () => {
    renderWithProviders(
      <Drawer onOpenChange={() => {}} open theme="admin" title="Menu">
        <p>items</p>
      </Drawer>,
    );
    const root = screen.getByRole("dialog").closest("[data-modal-root]");
    expect(root).toHaveAttribute("data-portal-theme", "admin");
    cleanup();
    renderWithProviders(
      <Drawer onOpenChange={() => {}} open title="Plain">
        <p>items</p>
      </Drawer>,
    );
    expect(
      screen.getByRole("dialog").closest("[data-modal-root]"),
    ).not.toHaveAttribute("data-portal-theme");
  });
});
