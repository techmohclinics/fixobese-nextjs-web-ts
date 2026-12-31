import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import UploadDialog from "@/components/records/upload-dialog";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const options = {
  categories: [
    { category: "Prescriptions", types: ["Prescription"] },
    { category: "Reports", types: ["Lab report", "Other"] },
    {
      category: "Bills",
      types: ["Consultation", "Lab tests bill", "Programme fee"],
    },
  ],
  formats: ["heic", "jpg", "pdf", "png"],
  maxMb: 10,
};
const open = async () => {
  request.mockResolvedValue({ data: options });
  const onDone = vi.fn();
  const onClose = vi.fn();
  renderWithProviders(
    <UploadDialog onClose={onClose} onDone={onDone} patientId="FXO-1" />,
  );
  await screen.findByText("Upload a document");
  await waitFor(() => expect(request).toHaveBeenCalled());
  return { onDone, onClose };
};
const file = (name: string, size = 100) =>
  new File([new Uint8Array(size)], name, { type: "application/pdf" });

describe("upload dialog (ADM-114)", () => {
  it("TC-ADM-114-01 (axe, no violations) type stays disabled until a category is chosen", async () => {
    await open();
    expect(screen.getByLabelText(/Document type/)).toBeDisabled();
    await userEvent.selectOptions(
      screen.getByLabelText(/What are you uploading/),
      "Reports",
    );
    expect(screen.getByLabelText(/Document type/)).toBeEnabled();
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

  it("TC-ADM-114-12 Bills is offered as a third category with its own types (decision 0127)", async () => {
    await open();
    await userEvent.selectOptions(
      screen.getByLabelText(/What are you uploading/),
      "Bills",
    );
    expect(screen.getByRole("option", { name: "Programme fee" })).toBeTruthy();
    expect(screen.queryByRole("option", { name: "Lab report" })).toBeNull();
  });

  it("TC-ADM-114-02 only the chosen category's types are offered and the type clears on change", async () => {
    await open();
    const cat = screen.getByLabelText(/What are you uploading/);
    await userEvent.selectOptions(cat, "Reports");
    expect(screen.getByRole("option", { name: "Lab report" })).toBeTruthy();
    await userEvent.selectOptions(
      screen.getByLabelText(/Document type/),
      "Other",
    );
    await userEvent.selectOptions(cat, "Prescriptions");
    expect(screen.queryByRole("option", { name: "Lab report" })).toBeNull();
    expect(
      (screen.getByLabelText(/Document type/) as HTMLSelectElement).value,
    ).toBe("");
  });

  it("TC-ADM-114-03 an empty form shows the inline errors and sends nothing", async () => {
    await open();
    request.mockClear();
    await userEvent.click(screen.getByRole("button", { name: "Upload" }));
    expect(
      await screen.findByText("Choose Prescription or Report."),
    ).toBeTruthy();
    expect(screen.getByText("Choose a document type.")).toBeTruthy();
    expect(screen.getByText("Choose a file.")).toBeTruthy();
    expect(screen.getByText("Please enter Document name")).toBeTruthy();
    expect(request).not.toHaveBeenCalled();
  });

  it("TC-ADM-114-04 a file that is too large or a format that is off is refused before any request", async () => {
    await open();
    await userEvent.selectOptions(
      screen.getByLabelText(/What are you uploading/),
      "Reports",
    );
    await userEvent.selectOptions(
      screen.getByLabelText(/Document type/),
      "Other",
    );
    request.mockClear();
    const input = screen.getByLabelText(/^File/);
    await userEvent.upload(input, file("big.pdf", 11 * 1024 * 1024));
    await userEvent.click(screen.getByRole("button", { name: "Upload" }));
    expect(
      await screen.findByText("The file is too large. The limit is 10 MB."),
    ).toBeTruthy();
    await userEvent.upload(input, file("scan.exe"), { applyAccept: false });
    await userEvent.click(screen.getByRole("button", { name: "Upload" }));
    expect(
      await screen.findByText(/This file type isn't allowed/),
    ).toBeTruthy();
    expect(request).not.toHaveBeenCalled();
  });

  it("TC-ADM-114-05 the name defaults to the type and 61 characters is refused", async () => {
    await open();
    await userEvent.selectOptions(
      screen.getByLabelText(/What are you uploading/),
      "Reports",
    );
    await userEvent.selectOptions(
      screen.getByLabelText(/Document type/),
      "Lab report",
    );
    const name = screen.getByLabelText(/Document name/) as HTMLInputElement;
    expect(name.value).toBe("Lab report");
    await userEvent.clear(name);
    await userEvent.type(name, "a".repeat(61));
    await userEvent.upload(screen.getByLabelText(/^File/), file("a.pdf"));
    await userEvent.click(screen.getByRole("button", { name: "Upload" }));
    expect(
      await screen.findByText("Document name can be at most 60 characters."),
    ).toBeTruthy();
  });

  it("TC-ADM-114-06 a note over 300 characters is refused", async () => {
    await open();
    await userEvent.selectOptions(
      screen.getByLabelText(/What are you uploading/),
      "Reports",
    );
    await userEvent.selectOptions(
      screen.getByLabelText(/Document type/),
      "Other",
    );
    await userEvent.upload(screen.getByLabelText(/^File/), file("a.pdf"));
    await userEvent.click(screen.getByLabelText(/Note for the patient/));
    await userEvent.paste("n".repeat(301));
    await userEvent.click(screen.getByRole("button", { name: "Upload" }));
    expect(
      await screen.findByText("Note can be at most 300 characters."),
    ).toBeTruthy();
  });

  it("TC-ADM-114-08 Cancel closes without sending anything", async () => {
    const { onClose } = await open();
    request.mockClear();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalled();
    expect(request).not.toHaveBeenCalled();
  });
});

describe("upload transfer (ADM-115)", () => {
  it("TC-ADM-115-02 a refused field is shown on the File field and the dialog stays open", async () => {
    const { onDone } = await open();
    await userEvent.selectOptions(
      screen.getByLabelText(/What are you uploading/),
      "Reports",
    );
    await userEvent.selectOptions(
      screen.getByLabelText(/Document type/),
      "Other",
    );
    await userEvent.upload(screen.getByLabelText(/^File/), file("a.pdf"));
    request.mockRejectedValueOnce(
      new AppError({
        kind: "validation",
        status: 422,
        code: "validation_error",
        details: { fields: ["size"] },
      }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Upload" }));
    expect(
      await screen.findByText("The file is too large. The limit is 10 MB."),
    ).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.getByText("Upload a document")).toBeTruthy();
  });

  it("TC-ADM-115-05 a failed step shows the retry message and keeps the form", async () => {
    const { onDone } = await open();
    await userEvent.selectOptions(
      screen.getByLabelText(/What are you uploading/),
      "Reports",
    );
    await userEvent.selectOptions(
      screen.getByLabelText(/Document type/),
      "Other",
    );
    await userEvent.upload(screen.getByLabelText(/^File/), file("a.pdf"));
    request.mockRejectedValueOnce(
      new AppError({ kind: "server", status: 500, code: "internal" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Upload" }));
    expect(
      await screen.findByText("Upload failed. Please try again."),
    ).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();
    expect(
      (screen.getByLabelText(/Document name/) as HTMLInputElement).value,
    ).toBe("Other");
  });
});
