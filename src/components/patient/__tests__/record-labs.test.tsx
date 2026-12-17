import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import RecordLabs from "@/components/patient/record-labs";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const lab = (code: string, label: string | null, active = true) => ({
  code,
  label,
  unit: "%",
  normalRange: "4 to 5.6",
  active,
});
const record = (
  labs = [
    lab("hba1c", "HbA1c"),
    lab("old", "Old test", false),
    lab("none", null),
  ],
) => ({
  sections: [{ number: 7, name: "Labs", domain: "", questions: [], labs }],
  labs: { hba1c: { value: 6.5, measuredOn: "2026-12-01" } },
  derived: { homaIr: null },
  expectedModified: "tok1",
});
const open = async (rec = record()) => {
  request.mockResolvedValueOnce({ data: rec });
  const onSaved = vi.fn();
  renderWithProviders(<RecordLabs onSaved={onSaved} patientId="FXO-1" />);
  await userEvent.click(
    screen.getByRole("button", { name: "Record lab values" }),
  );
  await screen.findByLabelText(/HbA1c/);
  return onSaved;
};

describe("record lab values (ADM-123)", () => {
  it("TC-ADM-123-01 (axe, no violations) only labs that are set up are shown", async () => {
    await open();
    expect(screen.getByLabelText(/Old test/)).toHaveAttribute("readonly");
    expect(screen.queryByLabelText(/none/i)).toBeNull();
    expect(screen.getAllByText(/Normal: 4 to 5.6/).length).toBe(2);
    expect(
      (
        await axe(document.body, {
          rules: {
            "color-contrast": { enabled: false },
            region: { enabled: false },
          },
        })
      ).violations.map((v) => v.id),
    ).toEqual([]);
  });

  it("TC-ADM-123-03 a non-number is refused and an emptied box sends null", async () => {
    await open();
    const box = screen.getByLabelText(/HbA1c/);
    await userEvent.clear(box);
    await userEvent.type(box, "abc");
    request.mockClear();
    await userEvent.click(screen.getByRole("button", { name: "Save values" }));
    expect(await screen.findByText(/Enter a number/)).toBeTruthy();
    expect(request).not.toHaveBeenCalled();
    await userEvent.clear(box);
    request.mockResolvedValueOnce({ data: { changedSections: [7] } });
    await userEvent.click(screen.getByRole("button", { name: "Save values" }));
    await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
    expect(request.mock.calls[0][1].body).toMatchObject({
      labs: { hba1c: null },
      expectedModified: "tok1",
    });
  });

  it("TC-ADM-123-04 saves only the changed lab, then reports and refreshes once", async () => {
    const onSaved = await open();
    const box = screen.getByLabelText(/HbA1c/);
    await userEvent.clear(box);
    await userEvent.type(box, "7.1");
    request.mockClear();
    request.mockResolvedValueOnce({ data: { changedSections: [7] } });
    const save = screen.getByRole("button", { name: "Save values" });
    await userEvent.dblClick(save);
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][1].body).toMatchObject({
      labs: { hba1c: 7.1 },
      expectedModified: "tok1",
    });
  });

  it("TC-ADM-123-05 nothing changed says so and sends nothing", async () => {
    await open();
    request.mockClear();
    await userEvent.click(screen.getByRole("button", { name: "Save values" }));
    expect(await screen.findByText("No changes to save.")).toBeTruthy();
    expect(request).not.toHaveBeenCalled();
  });

  it("TC-ADM-123-06 a conflict keeps the typed values", async () => {
    const onSaved = await open();
    const box = screen.getByLabelText(/HbA1c/) as HTMLInputElement;
    await userEvent.clear(box);
    await userEvent.type(box, "7.1");
    request.mockRejectedValueOnce(
      new AppError({ kind: "conflict", status: 409, code: "conflict" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Save values" }));
    expect(await screen.findByText(/changed by someone else/)).toBeTruthy();
    expect(box.value).toBe("7.1");
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("TC-ADM-123-07 the ERP's refusals are shown on their fields all at once", async () => {
    await open();
    const box = screen.getByLabelText(/HbA1c/);
    await userEvent.clear(box);
    await userEvent.type(box, "7.1");
    request.mockRejectedValueOnce(
      new AppError({
        kind: "validation",
        status: 422,
        code: "validation_error",
        details: {
          fields: { hba1c: "number", labs_measured_on: "before_birth" },
        },
      }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Save values" }));
    expect(
      await screen.findByText(/Enter a number, zero or higher/),
    ).toBeTruthy();
    expect(screen.getAllByRole("alert").length).toBeGreaterThanOrEqual(2);
  });

  it("TC-ADM-123-09 with no active lab test an empty message is shown", async () => {
    request.mockResolvedValueOnce({ data: record([lab("x", "Old", false)]) });
    renderWithProviders(<RecordLabs onSaved={vi.fn()} patientId="FXO-1" />);
    await userEvent.click(
      screen.getByRole("button", { name: "Record lab values" }),
    );
    expect(
      await screen.findByText("No lab tests are set up yet."),
    ).toBeTruthy();
  });
});
