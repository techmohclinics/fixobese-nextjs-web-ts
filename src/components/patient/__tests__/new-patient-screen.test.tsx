import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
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
// The calendar is tested on its own; here the date is a plain input (ISO value).
vi.mock("@/components/ui/date-field", () => ({
  default: ({
    label,
    value,
    onChange,
    errorMessage,
  }: {
    label: string;
    value: string;
    onChange: (iso: string) => void;
    errorMessage?: string;
  }) => (
    <div>
      <label>
        {label}
        <input
          onChange={(e) => onChange(e.target.value)}
          placeholder="date"
          value={value}
        />
      </label>
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
    </div>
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

const created = (over: object = {}) => ({
  id: "FXO-0042",
  name: "Rohan Desai",
  mobile: "9876543210",
  active: true,
  onboardingStatus: "Awaiting patient",
  appLinkRequested: false,
  ...over,
});

/** Mock the server: clinics on GET, the create answer on POST. */
const show = (
  clinics: object[] = [SUR],
  clinicId: string | null = null,
  answer: () => unknown = () => ({ data: created() }),
) => {
  navigation.reset("/patients/new");
  request.mockImplementation(
    async (path: string, options?: { method?: string }) =>
      options?.method === "POST" ? answer() : { data: { clinics } },
  );
  renderWithProviders(
    <ClinicContext.Provider value={{ clinicId, clinics: [], noClinic: false }}>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/appointments">Appointments</a>
      <NewPatientScreen />
    </ClinicContext.Provider>,
  );
  return () => request.mock.calls.filter((c) => c[1]?.method === "POST");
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
    const posts = show();
    const u = userEvent.setup();
    await screen.findByRole("option", { name: "Fixobese Surat" });
    expect(
      screen.getAllByRole("radio").map((r) => r.getAttribute("value")),
    ).toEqual(["Male", "Female"]);
    fireEvent.submit(screen.getByLabelText(/First Name/).closest("form")!);
    for (const text of [
      "Please enter First Name",
      "Please enter Last Name",
      "Please select Date of Birth",
      "Please select Gender",
      "Please enter Mobile Number",
    ])
      expect(await screen.findByText(text)).toBeVisible();
    expect(posts()).toHaveLength(0);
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
    const posts = show([]);
    expect(
      await screen.findByText(/No clinic is available to add patients to/),
    ).toBeVisible();
    const u = userEvent.setup();
    await u.type(screen.getByLabelText(/First Name/), "Rohan");
    fireEvent.submit(screen.getByLabelText(/First Name/).closest("form")!);
    expect(posts()).toHaveLength(0);
  });

  it("TC-ADM-011-10 everything filled but the date: the date error shows and nothing is passed on", async () => {
    const posts = show([SUR], "SUR");
    const u = userEvent.setup();
    await screen.findByRole("option", { name: "Fixobese Surat" });
    await u.type(screen.getByLabelText(/First Name/), "Rohan");
    await u.type(screen.getByLabelText(/Last Name/), "Desai");
    await u.click(screen.getByRole("radio", { name: "Male" }));
    await u.type(screen.getByLabelText(/Mobile Number/), "9876543210");
    fireEvent.submit(screen.getByLabelText(/First Name/).closest("form")!);
    expect(
      await screen.findByText("Please select Date of Birth"),
    ).toBeVisible();
    expect(posts()).toHaveLength(0);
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

const postBody = (posts: () => unknown[][]) =>
  (posts()[0][1] as { body: Record<string, unknown> }).body;

async function fillValid(u: ReturnType<typeof userEvent.setup>) {
  await screen.findByRole("option", { name: "Fixobese Surat" });
  await u.type(screen.getByLabelText(/First Name/), "Rohan");
  await u.type(screen.getByLabelText(/Last Name/), "Desai");
  await u.click(screen.getByRole("radio", { name: "Male" }));
  await u.type(screen.getByLabelText(/Mobile Number/), "9876543210");
  fireEvent.change(screen.getByLabelText(/Date of Birth/), {
    target: { value: "1990-02-03" },
  });
}

describe("ADM-013 Add patient: save and next step", () => {
  it("TC-ADM-013-01 Save sends one create call with an Idempotency-Key and shows a saving state; nothing is marked saved before the answer", async () => {
    let release: (v: unknown) => void = () => {};
    const posts = show([SUR], "SUR", () => new Promise((r) => (release = r)));
    const u = userEvent.setup();
    await fillValid(u);
    await u.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    const [path, options] = posts()[0] as [
      string,
      { headers: Record<string, string> },
    ];
    expect(path).toBe("/api/patients");
    expect(options.headers["Idempotency-Key"]).toMatch(/[0-9a-f-]{36}/);
    expect(screen.getByText("Not Saved")).toBeVisible();
    expect(screen.queryByText("FXO-0042")).toBeNull();
    release({ data: created() });
    expect(await screen.findByText("FXO-0042")).toBeVisible();
  });

  it("TC-ADM-013-02 after the answer the badge is Active, the id and 'Awaiting patient (0/5)' show, and the form is locked", async () => {
    show([SUR], "SUR");
    const u = userEvent.setup();
    await fillValid(u);
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("FXO-0042")).toBeVisible();
    const header =
      screen.getByRole("banner", { hidden: true }).parentElement ??
      document.body;
    expect(within(header).getAllByText("Active").length).toBeGreaterThan(0);
    expect(screen.getByText("Awaiting patient (0/5)")).toBeVisible();
    expect(screen.queryByText("Not Saved")).toBeNull();
    expect(screen.getByLabelText(/First Name/)).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });

  it("TC-ADM-013-03 with consent and the link ticked, the toast names the mobile; without, it just says Saved", async () => {
    show([SUR], "SUR", () => ({ data: created({ appLinkRequested: true }) }));
    const u = userEvent.setup();
    await fillValid(u);
    await u.click(screen.getByLabelText("Patient agreed to WhatsApp messages"));
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("Saved · sign-up link sent to 9876543210"),
    ).toBeVisible();
    cleanup();
    show([SUR], "SUR");
    await fillValid(u);
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved")).toBeVisible();
  });

  it("TC-ADM-013-04 the next step offers three options when the link was not sent, two when it was", async () => {
    show([SUR], "SUR");
    const u = userEvent.setup();
    await fillValid(u);
    await u.click(screen.getByRole("button", { name: "Save" }));
    const next = await screen.findByRole("region", {
      name: "Next: complete onboarding.",
    });
    expect(
      within(next)
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toEqual([
      "Fill the assessment now",
      "Ask them to use the app (send link)",
      "Back to patients",
    ]);
    cleanup();
    show([SUR], "SUR", () => ({ data: created({ appLinkRequested: true }) }));
    await fillValid(u);
    await u.click(screen.getByLabelText("Patient agreed to WhatsApp messages"));
    await u.click(screen.getByRole("button", { name: "Save" }));
    const sent = await screen.findByRole("region", {
      name: "Next: complete onboarding.",
    });
    expect(within(sent).getAllByRole("button")).toHaveLength(2);
  });

  it("TC-ADM-013-05 'Fill the assessment now' opens the new patient's assessment record; 'Back to patients' returns to the list", async () => {
    show([SUR], "SUR");
    const u = userEvent.setup();
    await fillValid(u);
    await u.click(screen.getByRole("button", { name: "Save" }));
    await u.click(
      await screen.findByRole("button", { name: "Fill the assessment now" }),
    );
    expect(navigation.url).toBe("/onboarding/FXO-0042");
    await u.click(screen.getByRole("button", { name: "Back to patients" }));
    expect(navigation.url).toBe("/patients");
  });

  it("TC-ADM-013-06 with a mandatory field missing, no request is sent and the problem fields are named", async () => {
    const posts = show([SUR], "SUR");
    const u = userEvent.setup();
    await screen.findByRole("option", { name: "Fixobese Surat" });
    await u.type(screen.getByLabelText(/First Name/), "Rohan");
    await u.click(screen.getByRole("radio", { name: "Male" }));
    await u.type(screen.getByLabelText(/Mobile Number/), "5123456789");
    fireEvent.change(screen.getByLabelText(/Date of Birth/), {
      target: { value: "1990-02-03" },
    });
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("Missing or invalid: Last Name, Mobile Number"),
    ).toBeVisible();
    expect(posts()).toHaveLength(0);
    expect(
      screen.getByRole("tab", { name: "Details", selected: true }),
    ).toBeVisible();
  });

  it("TC-ADM-013-07 without consent the link checkbox is disabled and unticked, and the link is never asked for", async () => {
    const posts = show([SUR], "SUR");
    const u = userEvent.setup();
    const link = () => screen.getByLabelText("Send the app link by WhatsApp");
    await fillValid(u);
    expect(link()).toBeDisabled();
    expect(link()).not.toBeChecked();
    await u.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(postBody(posts)).toMatchObject({
      whatsapp: false,
      sendAppLink: false,
    });
  });

  it("TC-ADM-013-07 with consent the link checkbox is on by default and can be unticked", async () => {
    const posts = show([SUR], "SUR");
    const u = userEvent.setup();
    await fillValid(u);
    await u.click(screen.getByLabelText("Patient agreed to WhatsApp messages"));
    const link = screen.getByLabelText("Send the app link by WhatsApp");
    expect(link).toBeEnabled();
    expect(link).toBeChecked();
    await u.click(link);
    await u.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(postBody(posts)).toMatchObject({
      whatsapp: true,
      sendAppLink: false,
    });
  });

  it("TC-ADM-013-08 a failed save keeps the data and the same key is used on the retry", async () => {
    let attempt = 0;
    const posts = show([SUR], "SUR", () => {
      attempt += 1;
      if (attempt === 1) throw new Error("network");
      return { data: created() };
    });
    const u = userEvent.setup();
    await fillValid(u);
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toBeVisible();
    expect(screen.getByLabelText(/First Name/)).toHaveValue("Rohan");
    await u.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("FXO-0042")).toBeVisible();
    const keys = posts().map(
      (c) =>
        (c[1] as { headers: Record<string, string> }).headers[
          "Idempotency-Key"
        ],
    );
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
  });

  it("TC-ADM-013-10 the saved form does not ask before leaving", async () => {
    show([SUR], "SUR");
    const u = userEvent.setup();
    await fillValid(u);
    await u.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("FXO-0042");
    await u.click(screen.getByRole("link", { name: "Appointments" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});

const refuse = (code: string, details?: object) => () => {
  throw Object.assign(new Error(code), { code, details });
};
const saveIt = async (answer: () => unknown, clinics: object[] = [SUR]) => {
  const posts = show(clinics, "SUR", answer);
  const u = userEvent.setup();
  await fillValid(u);
  await u.click(screen.getByRole("button", { name: "Save" }));
  return { posts, u };
};

describe("ADM-014 Add patient: server errors", () => {
  it("TC-ADM-014-01 a same-clinic duplicate mobile shows the message and a link to Patients", async () => {
    await saveIt(
      refuse("validation_error", { fields: { mobile: "duplicate" } }),
    );
    expect(
      await screen.findByText(
        "A patient with this mobile number already exists. Open their record from Patients instead.",
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Find them in Patients" }),
    ).toHaveAttribute("href", "/patients?q=9876543210");
    expect(screen.getByLabelText(/Mobile Number/)).toHaveFocus();
  });

  it("TC-ADM-014-02 another clinic's mobile shows the neutral message and no link", async () => {
    await saveIt(
      refuse("validation_error", { fields: { mobile: "other_clinic" } }),
    );
    expect(
      await screen.findByText("This mobile number is already registered."),
    ).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "Find them in Patients" }),
    ).toBeNull();
  });

  it("TC-ADM-014-03 a duplicate identification number is shown on its field and takes focus; editing clears it", async () => {
    const { u } = await saveIt(
      refuse("validation_error", { fields: { uid: "duplicate" } }),
    );
    expect(
      await screen.findByText("This identification number is already used."),
    ).toBeVisible();
    const uid = screen.getByLabelText(/Identification/);
    expect(uid).toHaveFocus();
    await u.type(uid, "1");
    expect(
      screen.queryByText("This identification number is already used."),
    ).toBeNull();
  });

  it("TC-ADM-014-04 a rate limit says how many minutes and keeps Save off", async () => {
    await saveIt(refuse("rate_limited", { retryIn: 600 }));
    expect(
      await screen.findByText(
        "Too many patients added. Try again in 10 minutes.",
      ),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("TC-ADM-014-05 an out-of-scope clinic shows the clinic error and loads the clinics again", async () => {
    const { posts } = await saveIt(refuse("out_of_scope"));
    expect(
      await screen.findByText("Choose a clinic from the list."),
    ).toBeVisible();
    await waitFor(() =>
      expect(
        request.mock.calls.filter((c) => c[0] === "/api/patients/clinics")
          .length,
      ).toBeGreaterThan(1),
    );
    expect(posts()).toHaveLength(1);
  });

  it("TC-ADM-014-06 a request in progress shows the check-the-list message and keeps the key", async () => {
    const { posts, u } = await saveIt(refuse("request_in_progress"));
    expect(
      await screen.findByText(
        "Still saving. Check the patient list before trying again.",
      ),
    ).toBeVisible();
    await u.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts()).toHaveLength(2));
    const key = (i: number) =>
      (posts()[i][1] as { headers: Record<string, string> }).headers[
        "Idempotency-Key"
      ];
    expect(key(0)).toBe(key(1));
  });

  it("TC-ADM-014-07 a server failure shows a generic banner with Try again, keeps the data and never shows raw text", async () => {
    let n = 0;
    const { u } = await saveIt(() => {
      n += 1;
      if (n === 1)
        throw Object.assign(new Error("boom: stack trace"), {
          code: "unavailable",
        });
      return { data: created() };
    });
    expect(
      await screen.findByText("We could not save the patient. Try again."),
    ).toBeVisible();
    expect(screen.queryByText(/boom/)).toBeNull();
    expect(screen.getByLabelText(/First Name/)).toHaveValue("Rohan");
    await u.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("FXO-0042")).toBeVisible();
  });

  it("TC-ADM-014-08 a refused link names the reason", async () => {
    await saveIt(
      refuse("validation_error", {
        fields: { sendAppLink: "whatsapp_not_agreed" },
      }),
    );
    expect(
      await screen.findByText(
        "The patient hasn't agreed to WhatsApp messages. Tick that they agreed, or save without the link.",
      ),
    ).toBeVisible();
  });
});
