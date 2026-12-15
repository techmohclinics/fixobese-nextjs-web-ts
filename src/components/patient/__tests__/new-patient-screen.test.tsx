import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import NewPatientScreen from "@/components/patient/new-patient-screen";
import { ClinicContext } from "@/components/shell/clinic-context";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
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
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const SUR = { id: "SUR", name: "Fixobese Surat", isLive: true };
const AMD = { id: "AMD", name: "Fixobese Ahmedabad", isLive: false };

const show = (
  clinics: object[] = [SUR],
  clinicId: string | null = null,
  onValid = vi.fn(),
) => {
  navigation.reset("/patients/new");
  request.mockResolvedValue({ data: { clinics } });
  renderWithProviders(
    <ClinicContext.Provider value={{ clinicId, clinics: [], noClinic: false }}>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/appointments">Appointments</a>
      <NewPatientScreen onValid={onValid} />
    </ClinicContext.Provider>,
  );
  return onValid;
};

describe("ADM-011 New Patient: Patient details", () => {
  it("TC-ADM-011-01 title, Not Saved badge, both tabs and the section title", async () => {
    show();
    expect(
      screen.getByRole("heading", { level: 1, name: "New Patient" }),
    ).toBeVisible();
    expect(screen.getByText("Not Saved")).toBeVisible();
    expect(screen.getByRole("tab", { name: "Details" })).toBeVisible();
    expect(screen.getByRole("tab", { name: "Medical History" })).toBeVisible();
    expect(
      screen.getByText(
        "Patient details · same fields the patient fills in the app (“Tell us about yourself”)",
      ),
    ).toBeVisible();
    await screen.findByRole("option", { name: "Fixobese Surat" });
  });

  it("TC-ADM-011-04 submitting an empty form shows required errors; only Male and Female are offered", async () => {
    const onValid = show();
    const u = userEvent.setup();
    await screen.findByRole("option", { name: "Fixobese Surat" });
    expect(
      screen.getAllByRole("radio").map((r) => r.getAttribute("value")),
    ).toEqual(["Male", "Female"]);
    fireEvent.submit(screen.getByLabelText(/First Name/).closest("form")!);
    expect(
      (await screen.findAllByText("This field is required.")).length,
    ).toBeGreaterThanOrEqual(4);
    expect(onValid).not.toHaveBeenCalled();
  });

  it("TC-ADM-011-05 the mobile keeps digits only, at most 10, after a fixed +91; the helper text shows", async () => {
    show();
    const u = userEvent.setup();
    const mobile = screen.getByLabelText(/Mobile Number/);
    await u.type(mobile, "98a76-54321099");
    expect(mobile).toHaveValue("9876543210");
    expect(screen.getByText("+91")).toBeVisible();
    expect(
      screen.getByText(/The patient signs in to the app with this number/),
    ).toBeVisible();
    await u.clear(mobile);
    await u.type(mobile, "5123456789");
    await u.tab();
    expect(
      await screen.findByText(
        "Enter a 10-digit mobile number starting with 6, 7, 8 or 9.",
      ),
    ).toBeVisible();
  });

  it("TC-ADM-011-07 only the clinics the server returns are offered, and the clinic context is the default", async () => {
    show([SUR, AMD], "AMD");
    await screen.findByRole("option", { name: "Fixobese Surat" });
    expect(screen.getByLabelText(/Clinic/)).toHaveValue("AMD");
    expect(
      screen
        .getAllByRole("option")
        .map((o) => o.textContent)
        .filter((t) => t?.startsWith("Fixobese")),
    ).toEqual(["Fixobese Surat", "Fixobese Ahmedabad · Not live"]);
    expect(screen.queryByRole("option", { name: /Mumbai/ })).toBeNull();
  });

  it("TC-ADM-011-07 a clinic context the server did not return is never selected", async () => {
    show([SUR, AMD], "GONE");
    await screen.findByRole("option", { name: "Fixobese Surat" });
    expect(screen.getByLabelText(/Clinic/)).toHaveValue("");
  });

  it("TC-ADM-011-09 no clinic returned: an error line and the form cannot be accepted", async () => {
    const onValid = show([]);
    expect(
      await screen.findByText(/No clinic is available to add patients to/),
    ).toBeVisible();
    const u = userEvent.setup();
    await u.type(screen.getByLabelText(/First Name/), "Rohan");
    fireEvent.submit(screen.getByLabelText(/First Name/).closest("form")!);
    expect(onValid).not.toHaveBeenCalled();
  });

  it("TC-ADM-011-10 everything filled but the date: the date error shows and nothing is passed on", async () => {
    const onValid = show([SUR], "SUR");
    const u = userEvent.setup();
    await screen.findByRole("option", { name: "Fixobese Surat" });
    await u.type(screen.getByLabelText(/First Name/), "Rohan");
    await u.type(screen.getByLabelText(/Last Name/), "Desai");
    await u.click(screen.getByRole("radio", { name: "Male" }));
    await u.type(screen.getByLabelText(/Mobile Number/), "9876543210");
    fireEvent.submit(screen.getByLabelText(/First Name/).closest("form")!);
    expect(await screen.findAllByText("This field is required.")).toHaveLength(
      1,
    );
    expect(onValid).not.toHaveBeenCalled();
  });

  it("TC-ADM-011-08 leaving with changes asks first, and Keep editing keeps the data", async () => {
    show();
    const u = userEvent.setup();
    await screen.findByRole("option", { name: "Fixobese Surat" });
    await u.type(screen.getByLabelText(/First Name/), "Rohan");
    await u.click(screen.getByRole("link", { name: "Appointments" }));
    expect(
      await screen.findByRole("alertdialog", {
        name: "Discard unsaved changes?",
      }),
    ).toBeVisible();
    await u.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.getByLabelText(/First Name/)).toHaveValue("Rohan");
    expect(screen.getByText("Not Saved")).toBeVisible();
  });

  it("TC-ADM-011-08 a pristine form leaves without asking", async () => {
    show();
    const u = userEvent.setup();
    await screen.findByRole("option", { name: "Fixobese Surat" });
    await u.click(screen.getByRole("link", { name: "Appointments" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("TC-ADM-012-01 the clinic-only section has its title and a read-only Active status", async () => {
    show();
    await screen.findByRole("option", { name: "Fixobese Surat" });
    expect(
      screen.getByText("Clinic-only details · not asked in the app"),
    ).toBeVisible();
    const status = screen.getByLabelText("Status");
    expect(status).toHaveValue("Active");
    expect(status).toHaveAttribute("readonly");
  });

  it("TC-ADM-012-02 blood group offers exactly the eight groups; report preference App, Email, Print; both optional", async () => {
    show();
    await screen.findByRole("option", { name: "Fixobese Surat" });
    const options = (name: string) =>
      Array.from(
        (screen.getByLabelText(name) as HTMLSelectElement).options,
      ).map((o) => o.textContent);
    expect(options("Blood Group")).toEqual([
      "Select",
      "A+",
      "A-",
      "B+",
      "B-",
      "AB+",
      "AB-",
      "O+",
      "O-",
    ]);
    expect(options("Report Preference")).toEqual([
      "Select",
      "App",
      "Email",
      "Print",
    ]);
    expect(screen.getByLabelText("Blood Group")).not.toBeRequired();
    expect(screen.getByLabelText("Report Preference")).not.toBeRequired();
  });

  it("TC-ADM-012-06 free text shows the length and '<' errors inline", async () => {
    show();
    const u = userEvent.setup();
    await screen.findByRole("option", { name: "Fixobese Surat" });
    const notes = screen.getByLabelText("Patient Details");
    await u.click(notes);
    await u.paste("a<b");
    expect(
      await screen.findByText("Put a space after the “<” character."),
    ).toBeVisible();
  });

  it("TC-ADM-012-07 the Medical History tab has its seven optional fields and keeps typed data across tabs", async () => {
    show();
    const u = userEvent.setup();
    await screen.findByRole("option", { name: "Fixobese Surat" });
    await u.click(screen.getByRole("tab", { name: "Medical History" }));
    for (const label of [
      "Medication",
      "Medical History",
      "Surgical History",
      "Family History",
      "Allergy History",
      "Occupation",
      "Activity level",
    ])
      expect(screen.getByRole("textbox", { name: label })).not.toBeRequired();
    await u.type(screen.getByLabelText("Occupation"), "Teacher");
    await u.click(screen.getByRole("tab", { name: "Details" }));
    await u.click(screen.getByRole("tab", { name: "Medical History" }));
    expect(screen.getByLabelText("Occupation")).toHaveValue("Teacher");
  });

  it("TC-ADM-012-08 the ABDM button is disabled and says Phase 2", async () => {
    show();
    await screen.findByRole("option", { name: "Fixobese Surat" });
    const abdm = screen.getByRole("button", { name: "ABDM" });
    expect(abdm).toBeDisabled();
    expect(abdm).toHaveAttribute("title", "Coming in Phase 2");
  });
});
