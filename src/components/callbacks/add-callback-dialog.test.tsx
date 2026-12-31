import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import AddCallbackDialog from "@/components/callbacks/add-callback-dialog";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
afterEach(cleanup);

describe("TC-ADM-067-20 mandatory fields in the Add call-back dialog", () => {
  it("TC-ADM-067-20 marks clinic, name and mobile with a red asterisk, leaves optional fields unmarked, and shows the Required note", () => {
    renderWithProviders(
      <AddCallbackDialog
        clinics={[
          { id: "C1", name: "Surat" },
          { id: "C2", name: "Pune" },
        ]}
        defaultClinic="C1"
        onClose={vi.fn()}
        onDone={vi.fn()}
      />,
    );
    const marked = (label: string) =>
      screen.getByText(label).querySelector('span[aria-hidden="true"]');
    for (const label of ["Preferred clinic", "Name", "Mobile number"]) {
      const star = marked(label);
      expect(star?.textContent, label).toBe("*");
      expect(star?.className, label).toContain("text-destructive");
    }
    for (const label of ["Source", "Best time to call"]) {
      expect(marked(label), label).toBeNull();
    }
    expect(screen.getByText("* Required")).toBeTruthy();
    expect(
      screen.getByPlaceholderText("Full name").getAttribute("aria-required"),
    ).toBe("true");
  });
});
