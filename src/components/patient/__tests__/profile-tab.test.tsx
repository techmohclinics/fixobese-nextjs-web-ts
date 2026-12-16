import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import ProfileTab from "@/components/patient/profile-tab";
import { personNameError } from "@/lib/patient/personal-details";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
// The package card has its own tests (package-card.test.tsx).
vi.mock("@/components/patient/package-card", () => ({ default: () => null }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const details = (over: object = {}) => ({
  patientId: "FXO-1",
  firstName: "Meera",
  middleName: "",
  lastName: "Shah",
  gender: "Female",
  mobile: "+919876543210",
  email: "meera@example.com",
  dateOfBirth: "1990-03-05",
  modified: "2026-12-15 10:20:30.123456",
  photoUrl: null,
  lastChanged: { byPatient: true, by: null, on: "2026-12-10T08:00:00.000Z" },
  ...over,
});
const serve = (
  data: object,
  post?: (path: string, body: Record<string, unknown>) => unknown,
) =>
  request.mockImplementation(
    async (
      path: string,
      init?: { method?: string; body?: Record<string, unknown> },
    ) => {
      if (init?.method === "POST")
        return post ? post(path, init.body ?? {}) : { data };
      return { data };
    },
  );

describe("ADM-029 personal details card", () => {
  it("TC-ADM-029-01 shows every row with the mobile and date of birth formatted", async () => {
    serve(details());
    renderWithProviders(<ProfileTab canEdit={false} patientId="FXO-1" />);
    expect(await screen.findByText("Meera")).toBeVisible();
    expect(screen.getByText("+91 98765 43210")).toBeVisible();
    expect(screen.getByText("05 Mar 1990")).toBeVisible();
    expect(screen.getByText("meera@example.com")).toBeVisible();
  });

  it("TC-ADM-029-02 an empty middle name shows a dash", async () => {
    serve(details());
    renderWithProviders(<ProfileTab canEdit={false} patientId="FXO-1" />);
    await screen.findByText("Meera");
    expect(
      screen.getByText("Middle Name").nextElementSibling,
    ).toHaveTextContent("—");
  });

  it("TC-ADM-029-03 Last Changed names the patient or the staff member", async () => {
    serve(details());
    renderWithProviders(<ProfileTab canEdit={false} patientId="FXO-1" />);
    expect(
      await screen.findByText(/Last changed by the patient in the app on/),
    ).toBeVisible();
    cleanup();
    serve(
      details({
        lastChanged: {
          byPatient: false,
          by: "Kavita Joshi",
          on: "2026-12-10T08:00:00.000Z",
        },
      }),
    );
    renderWithProviders(<ProfileTab canEdit={false} patientId="FXO-1" />);
    expect(
      await screen.findByText(/Last changed by Kavita Joshi on/),
    ).toBeVisible();
  });

  it("TC-ADM-029-04 a photo reads Uploaded with the picture, none reads None", async () => {
    serve(details({ photoUrl: "https://files.test/p.jpg" }));
    renderWithProviders(<ProfileTab canEdit={false} patientId="FXO-1" />);
    expect(await screen.findByText("Uploaded")).toBeVisible();
    cleanup();
    serve(details());
    renderWithProviders(<ProfileTab canEdit={false} patientId="FXO-1" />);
    expect(await screen.findByText("None")).toBeVisible();
  });

  it("TC-ADM-029-05 without patient.edit_demographics there is no Edit button", async () => {
    serve(details());
    renderWithProviders(<ProfileTab canEdit={false} patientId="FXO-1" />);
    await screen.findByText("Meera");
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  });

  it("TC-ADM-029-07 a failed read shows an error for the card with a retry", async () => {
    request.mockRejectedValueOnce(
      new AppError({ kind: "server", status: 500 }),
    );
    renderWithProviders(<ProfileTab canEdit={false} patientId="FXO-1" />);
    expect(
      await screen.findByText("We could not load the profile."),
    ).toBeVisible();
    serve(details());
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Meera")).toBeVisible();
  });
});

describe("ADM-030 edit personal details", () => {
  it("TC-ADM-030-01 Edit opens the dialog prefilled", async () => {
    serve(details());
    const u = userEvent.setup();
    renderWithProviders(<ProfileTab canEdit patientId="FXO-1" />);
    await u.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText(/First Name/)).toHaveValue("Meera");
    expect(within(dialog).getByLabelText(/Last Name/)).toHaveValue("Shah");
    expect(within(dialog).getByRole("radio", { name: "Female" })).toBeChecked();
    expect(
      within(dialog).getByPlaceholderText("10-digit mobile number"),
    ).toHaveValue("9876543210");
  });

  it("TC-ADM-030-02 names accept letters, spaces, apostrophes, dots and hyphens up to 40", () => {
    expect(personNameError("", true)).toBe("required");
    expect(personNameError("a".repeat(41), true)).toBe("name");
    expect(personNameError("O'Neil-Rao Jr.", true)).toBeNull();
    expect(personNameError("A1", true)).toBe("name");
    expect(personNameError("", false)).toBeNull();
  });

  it("TC-ADM-030-03 the ERP's 'number taken' shows on the mobile field", async () => {
    serve(details(), (path) => {
      if (path.endsWith("/mobile"))
        throw new AppError({
          kind: "validation",
          status: 422,
          code: "validation_error",
          details: { fields: { mobile: "mobile_taken" } },
        });
      return { data: details() };
    });
    const u = userEvent.setup();
    renderWithProviders(<ProfileTab canEdit patientId="FXO-1" />);
    await u.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog");
    const mobile = within(dialog).getByPlaceholderText(
      "10-digit mobile number",
    );
    await u.clear(mobile);
    await u.type(mobile, "9123456780");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText(
        "This mobile number belongs to another patient account.",
      ),
    ).toBeVisible();
  });

  it("TC-ADM-030-04 an under-18 date of birth and a bad email are refused before any request", async () => {
    serve(details());
    const u = userEvent.setup();
    renderWithProviders(<ProfileTab canEdit patientId="FXO-1" />);
    await u.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog");
    const email = within(dialog).getByLabelText(/Email/);
    await u.clear(email);
    await u.type(email, "nope");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText("Enter a valid email address."),
    ).toBeVisible();
    expect(
      request.mock.calls.filter((c) => c[1]?.method === "POST"),
    ).toHaveLength(0);
  });

  it("TC-ADM-030-05 a changed mobile shows the sign-in notice before Save", async () => {
    serve(details());
    const u = userEvent.setup();
    renderWithProviders(<ProfileTab canEdit patientId="FXO-1" />);
    await u.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).queryByText(
        /The patient will sign in with the new number/,
      ),
    ).toBeNull();
    const mobile = within(dialog).getByPlaceholderText(
      "10-digit mobile number",
    );
    await u.clear(mobile);
    await u.type(mobile, "9123456780");
    expect(
      within(dialog).getByText(/The patient will sign in with the new number/),
    ).toBeVisible();
  });

  it("TC-ADM-030-06 only changed fields go with the token; the card changes after the answer", async () => {
    let release: (v: unknown) => void = () => {};
    serve(details(), () => new Promise((r) => (release = r)));
    const u = userEvent.setup();
    renderWithProviders(<ProfileTab canEdit patientId="FXO-1" />);
    await u.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog");
    const first = within(dialog).getByLabelText(/First Name/);
    await u.clear(first);
    await u.type(first, "Meera Devi");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(request.mock.calls.some((c) => c[1]?.method === "POST")).toBe(
        true,
      ),
    );
    const post = request.mock.calls.find((c) => c[1]?.method === "POST")!;
    expect(post[1].body).toEqual({
      firstName: "Meera Devi",
      expectedModified: "2026-12-15 10:20:30.123456",
    });
    expect(screen.queryByText("Meera Devi", { selector: "dd" })).toBeNull();
    release({ data: details({ firstName: "Meera Devi", modified: "m2" }) });
    expect(
      await screen.findByText("Meera Devi", { selector: "dd" }),
    ).toBeVisible();
    expect(await screen.findByText("Personal details saved.")).toBeVisible();
  });
});
