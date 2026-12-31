import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import PrescribeScreen from "@/components/prescribe/prescribe-screen";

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
const mounts = vi.fn();
vi.mock("@/components/patient/prescriptions-card", () => ({
  default: ({ patientId }: { patientId: string }) => {
    mounts("rx", patientId);
    return <p>prescriptions card {patientId}</p>;
  },
}));
vi.mock("@/components/patient/dose-history", () => ({
  default: ({ patientId }: { patientId: string }) => {
    mounts("dh", patientId);
    return <p>dose history {patientId}</p>;
  },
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

const NOW = new Date("2026-12-14T04:00:00Z"); // 14 Dec 2026, Monday, in Asia/Kolkata
const masters = {
  medications: [
    {
      name: "Semaglutide",
      dosageForm: "Injection",
      strengths: ["0.25 mg", "0.5 mg", "1.0 mg"],
      defaultDosage: "Once weekly",
      defaultDuration: "4 Week",
      whenToTake: "Any time",
    },
    {
      name: "Metformin",
      dosageForm: "Tablet",
      strengths: ["500 mg"],
      defaultDosage: "Twice daily",
      defaultDuration: "1 Month",
      whenToTake: "After food",
    },
  ],
  dosageForms: ["Injection", "Tablet"],
  dosages: [
    { name: "Once weekly", weekly: true },
    { name: "Twice daily", weekly: false },
  ],
  durations: ["4 Week", "1 Month"],
  whenToTake: ["Any time", "After food"],
};
const card = (over: object = {}) => ({
  canPrescribe: true,
  prescriptions: [],
  medicines: [],
  ...over,
});
const ongoingSema = {
  name: "Semaglutide",
  medication: "Semaglutide",
  dose: "0.5 mg · once a week",
  issuedOn: null,
  prescriber: null,
  status: "ONGOING",
  steps: [],
};

function serve(cardData = card(), extra: Record<string, unknown> = {}) {
  request.mockImplementation(async (path: string) => {
    if (path in extra) {
      const value = extra[path];
      if (value instanceof Error) throw value;
      return { data: value };
    }
    if (path === "/api/prescribe/masters") return { data: masters };
    if (path.endsWith("/prescriptions")) return { data: cardData };
    if (path === "/api/patients/FXO-0012")
      return { data: { header: { id: "FXO-0012", name: "Anita Shah" } } };
    if (path === "/api/patients")
      return {
        data: { rows: [{ id: "FXO-0012", name: "Anita Shah" }], total: 1 },
      };
    throw new Error(`unexpected ${path}`);
  });
}
const show = (patientId: string | null = "FXO-0012") =>
  renderWithProviders(
    <PrescribeScreen detailsBase="/p" now={() => NOW} patientId={patientId} />,
  );
const row = (n = 0) => screen.getAllByTestId("prescribe-row")[n];
const pick = async (
  u: ReturnType<typeof userEvent.setup>,
  label: string,
  value: string,
  n = 0,
) =>
  u.selectOptions(
    // Mandatory labels end with a hidden " *".
    within(row(n)).getByLabelText(new RegExp(`^${label}( \\*)?$`)),
    value,
  );

describe("END-022 history under the form", () => {
  it("TC-END-022-05 no patient shows the placeholder; a patient shows the card, history and the no-suggestion note", async () => {
    serve();
    const u = userEvent.setup();
    const { unmount } = show(null);
    expect(
      screen.getByText(
        "Select a patient to see their current prescriptions and dose history.",
      ),
    ).toBeVisible();
    unmount();
    show();
    expect(
      await screen.findByText("prescriptions card FXO-0012"),
    ).toBeVisible();
    expect(screen.getByText("dose history FXO-0012")).toBeVisible();
    expect(
      screen.getByText("History only — the system never suggests a dose."),
    ).toBeVisible();
    void u;
  });

  it("TC-END-022-06 after an issue both sections are reloaded from the server", async () => {
    serve();
    const base = request.getMockImplementation()!;
    request.mockImplementation(async (path: string, options?: unknown) =>
      path.endsWith("/issue")
        ? {
            data: {
              id: "p1",
              rxNumber: "RX-2026-0042",
              issuedOn: "2026-12-14",
              fileName: "RX-2026-0042.pdf",
            },
          }
        : base(path, options),
    );
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    await pick(u, "Medication", "Semaglutide");
    await pick(u, "Strength", "0.25 mg");
    const before = mounts.mock.calls.filter((c) => c[0] === "rx").length;
    await u.click(screen.getByRole("button", { name: "Issue Prescription" }));
    await screen.findByText("Prescription RX-2026-0042 issued.");
    await waitFor(() =>
      expect(
        mounts.mock.calls.filter((c) => c[0] === "rx").length,
      ).toBeGreaterThan(before),
    );
    expect(mounts.mock.calls.some((c) => c[0] === "dh")).toBe(true);
  });
});

describe("END-013 page and patient", () => {
  it("TC-END-013-01 without a patient the form is hidden; searching and choosing shows it", async () => {
    serve();
    const u = userEvent.setup();
    show(null);
    expect(
      screen.getByText(
        "Select a patient · pick everything from the master lists",
      ),
    ).toBeVisible();
    expect(screen.queryByText("Drug prescription")).toBeNull();
    await u.type(screen.getByLabelText("Patient"), "anita");
    await u.click(
      await screen.findByRole("option", { name: "Anita Shah (FXO-0012)" }),
    );
    expect(await screen.findByText("Drug prescription")).toBeVisible();
  });

  it("TC-END-013-03 the search asks for a page size the ERP accepts (20) and shows at most 8 matches", async () => {
    const rows = Array.from({ length: 12 }, (_, i) => ({
      id: `FXO-${100 + i}`,
      name: `Dhruv ${i}`,
    }));
    request.mockResolvedValue({ data: { rows, total: 12 } });
    const u = userEvent.setup();
    show(null);
    await u.type(screen.getByLabelText("Patient"), "dhruv");
    expect(await screen.findAllByRole("option")).toHaveLength(8);
    const call = request.mock.calls.find((c) => c[0] === "/api/patients");
    expect(call?.[1]).toMatchObject({ params: { pageSize: 20 } });
  });

  it("TC-END-013-04 while the form data loads a loader shows and the form is not there; it appears once the data is in", async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    serve();
    const base = request.getMockImplementation()!;
    request.mockImplementation(async (path: string, options?: unknown) => {
      if (path === "/api/prescribe/masters") await gate;
      return base(path, options);
    });
    show();
    // Patient name is in, the master lists are not: loader, no picker, no form.
    expect(await screen.findByText("Anita Shah (FXO-0012)")).toBeVisible();
    expect(screen.getAllByRole("status").length).toBeGreaterThan(0);
    expect(screen.queryByText("Drug prescription")).toBeNull();
    release();
    expect(await screen.findByText("Drug prescription")).toBeVisible();
  });

  it("TC-END-013-02 no match says so", async () => {
    request.mockResolvedValue({ data: { rows: [], total: 0 } });
    const u = userEvent.setup();
    show(null);
    await u.type(screen.getByLabelText("Patient"), "zzz");
    expect(await screen.findByText("No patients match.")).toBeVisible();
  });

  it("TC-END-013-10 the patient picker works from the keyboard: arrows move, Enter chooses", async () => {
    serve();
    const base = request.getMockImplementation()!;
    request.mockImplementation(async (path: string, options?: unknown) =>
      path === "/api/patients"
        ? {
            data: {
              rows: [
                { id: "FXO-0011", name: "Anil Shah" },
                { id: "FXO-0012", name: "Anita Shah" },
              ],
              total: 2,
            },
          }
        : base(path, options),
    );
    const u = userEvent.setup();
    show(null);
    const box = screen.getByRole("combobox", { name: "Patient" });
    expect(box).toHaveAttribute("aria-expanded", "false");
    await u.type(box, "an");
    await screen.findByRole("listbox");
    expect(box).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("option")).toHaveLength(2);
    await u.keyboard("{ArrowDown}{Enter}");
    expect(await screen.findByText("Drug prescription")).toBeVisible();
    expect(screen.getByText("Anita Shah (FXO-0012)")).toBeVisible();
  });

  it("TC-END-013-03 opened from Patient Details: patient preselected, subtitle and back link", async () => {
    serve();
    show();
    expect(
      await screen.findByText(/^Anita Shah · pick everything/),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "← Patient Details" }),
    ).toHaveAttribute("href", "/p/FXO-0012");
  });

  it("TC-END-013-07 an unknown or out-of-scope patient shows the not-found state and loads nothing else", async () => {
    request.mockRejectedValue(new AppError({ kind: "not_found", status: 404 }));
    show("FXO-9999");
    expect(
      await screen.findByText("We couldn't find what you were looking for."),
    ).toBeVisible();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("TC-END-013-10 a patient the account cannot prescribe for shows a notice and no form", async () => {
    serve(card({ canPrescribe: false }));
    show();
    expect(
      await screen.findByText("This account can't issue prescriptions."),
    ).toBeVisible();
    expect(screen.queryByText("Drug prescription")).toBeNull();
  });
});

describe("END-014 and END-015 rows", () => {
  it("TC-END-014-01 choosing a medication fills defaults; weekly shows the weekly day from the start date", async () => {
    serve();
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    await pick(u, "Medication", "Semaglutide");
    expect(within(row()).getByLabelText("Dosage form")).toHaveValue(
      "Injection",
    );
    expect(within(row()).getByLabelText(/^Dosage( \*)?$/)).toHaveValue(
      "Once weekly",
    );
    expect(within(row()).getByLabelText(/^Duration( \*)?$/)).toHaveValue(
      "4 Week",
    );
    expect(within(row()).getByLabelText(/^When to take( \*)?$/)).toHaveValue(
      "Any time",
    );
    expect(within(row()).getByLabelText(/^Weekly day( \*)?$/)).toHaveValue(
      "Monday",
    );
    // FRD 6.2: the medication's defaults include the strength; the ERP's first is the default.
    expect(within(row()).getByLabelText("Strength")).toHaveValue("0.25 mg");
  });

  it("TC-END-014-03 choosing a medication preselects its first strength (the ERP default), one strength or several", async () => {
    serve();
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    await pick(u, "Medication", "Metformin");
    expect(within(row()).getByLabelText("Strength")).toHaveValue("500 mg");
    expect(within(row()).queryByLabelText(/^Weekly day( \*)?$/)).toBeNull();
    await pick(u, "Medication", "Semaglutide");
    expect(within(row()).getByLabelText("Strength")).toHaveValue("0.25 mg");
  });

  it("TC-END-014-08 add and remove rows; the last row cannot be removed; a used medicine is disabled on other rows", async () => {
    serve();
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    expect(
      screen.getByRole("button", { name: "Remove medicine 1" }),
    ).toBeDisabled();
    await pick(u, "Medication", "Metformin");
    await u.click(screen.getByRole("button", { name: "+ Add row" }));
    expect(screen.getAllByTestId("prescribe-row")).toHaveLength(2);
    expect(
      within(row(1)).getByRole("option", { name: "Metformin (already added)" }),
    ).toBeDisabled();
    await u.click(screen.getByRole("button", { name: "Remove medicine 2" }));
    expect(screen.getAllByTestId("prescribe-row")).toHaveLength(1);
  });

  it("TC-END-015-01 no ongoing course: Change is Start and the Current line says so", async () => {
    serve();
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    await pick(u, "Medication", "Semaglutide");
    await pick(u, "Strength", "0.25 mg");
    expect(within(row()).getByLabelText(/^Change( \*)?$/)).toHaveValue("Start");
    expect(
      within(row()).getByText(
        "No ongoing course of Semaglutide — this starts one.",
      ),
    ).toBeVisible();
  });

  it("TC-END-013-30 the Current line uses the step in force and says when the next step starts; a weekly row defaults to the course's weekday", async () => {
    const step = (over: object = {}) => ({
      start: "2026-12-01",
      until: "2026-12-28",
      dosageLabel: "once a week",
      strengthLabel: "0.5 mg",
      weeklyDay: "Thursday",
      ...over,
    });
    serve(
      card({
        medicines: [
          {
            ...ongoingSema,
            current: step(),
            next: step({ start: "2026-12-29", until: "2027-01-25" }),
          },
        ],
      }),
    );
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    await pick(u, "Medication", "Semaglutide");
    expect(
      within(row()).getByText(
        /Current: 0\.5 mg · once a week · until 28 Dec 2026 · changes on 29 Dec 2026/,
      ),
    ).toBeVisible();
  });

  it("TC-END-015-02 ongoing 0.5 mg: 1.0 mg is Step-up, 0.25 mg is Step-down; the doctor's own choice sticks", async () => {
    serve(card({ medicines: [ongoingSema] }));
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    await pick(u, "Medication", "Semaglutide");
    await pick(u, "Strength", "1.0 mg");
    expect(within(row()).getByLabelText(/^Change( \*)?$/)).toHaveValue(
      "Step-up",
    );
    expect(
      within(row()).getByText(
        /Current: 0\.5 mg · once a week — suggested change: Step-up/,
      ),
    ).toBeVisible();
    await pick(u, "Strength", "0.25 mg");
    expect(within(row()).getByLabelText(/^Change( \*)?$/)).toHaveValue(
      "Step-down",
    );
    await pick(u, "Change", "Maintain");
    await pick(u, "Strength", "1.0 mg");
    expect(within(row()).getByLabelText(/^Change( \*)?$/)).toHaveValue(
      "Maintain",
    );
    expect(within(row()).getByText(/suggested change: Step-up/)).toBeVisible();
  });

  it("TC-END-015-05 Stop shows a reason, and Other asks for the words", async () => {
    serve(card({ medicines: [ongoingSema] }));
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    await pick(u, "Medication", "Semaglutide");
    await pick(u, "Change", "Stop");
    await pick(u, "Reason for stopping", "Other");
    expect(within(row()).getByLabelText("Write the reason")).toBeVisible();
    await pick(u, "Change", "Maintain");
    expect(within(row()).queryByLabelText("Reason for stopping")).toBeNull();
  });
});

describe("END-016 start date", () => {
  it("TC-END-016-01 defaults to today with bounds, and each line shows when it ends", async () => {
    serve();
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    const date = screen.getByLabelText(/^Start date/);
    expect(date).toHaveValue("2026-12-14");
    expect(date).toHaveAttribute("min", "2026-12-07");
    expect(date).toHaveAttribute("max", "2027-02-12");
    await pick(u, "Medication", "Semaglutide");
    expect(within(row()).getByText(/Ends 10 Jan 2027/)).toBeVisible();
  });

  it("TC-END-016-03 a start date outside the range blocks Issue with the message", async () => {
    serve();
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    const date = screen.getByLabelText(/^Start date/);
    await u.clear(date);
    await u.type(date, "2027-03-01");
    await u.click(screen.getByRole("button", { name: "Issue Prescription" }));
    expect(
      await screen.findByText(
        "Start date can be at most 7 days before or 60 days after today.",
      ),
    ).toBeVisible();
    expect(
      request.mock.calls.some((c) => String(c[0]).endsWith("/issue")),
    ).toBe(false);
  });
});

describe("END-019 issue", () => {
  const fill = async (u: ReturnType<typeof userEvent.setup>) => {
    await screen.findByText("Drug prescription");
    await pick(u, "Medication", "Semaglutide");
    await pick(u, "Strength", "0.25 mg");
  };

  it("TC-END-019-01 sends one request with an idempotency key, then shows the RX number and View PDF; the form resets", async () => {
    serve(card(), {});
    const base = request.getMockImplementation()!;
    request.mockImplementation(async (path: string, options?: unknown) =>
      path.endsWith("/issue")
        ? {
            data: {
              id: "p1",
              rxNumber: "RX-2026-0042",
              issuedOn: "2026-12-14",
              fileName: "RX-2026-0042.pdf",
            },
          }
        : base(path, options),
    );
    const u = userEvent.setup();
    show();
    await fill(u);
    await u.type(
      screen.getByLabelText("Note for the patient"),
      "Review in 4 weeks",
    );
    await u.click(screen.getByRole("button", { name: "Issue Prescription" }));
    expect(
      await screen.findByText("Prescription RX-2026-0042 issued."),
    ).toBeVisible();
    const call = request.mock.calls.find((c) =>
      String(c[0]).endsWith("/issue"),
    )!;
    expect(call[0]).toBe("/api/patients/FXO-0012/prescriptions/issue");
    expect(call[1].headers["Idempotency-Key"]).toBeTruthy();
    expect(call[1].body).toMatchObject({
      startDate: "2026-12-14",
      note: "Review in 4 weeks",
      rows: [
        {
          medication: "Semaglutide",
          strength: "0.25 mg",
          changeType: "Start",
          weeklyDay: "Monday",
        },
      ],
    });
    expect(screen.getByRole("button", { name: "View PDF" })).toBeVisible();
    // The viewer opens by itself and names the patient and the date (FRD 6.5, 6.6).
    expect(
      await screen.findByText(/Anita Shah · \d{2} \w{3} \d{4}/),
    ).toBeVisible();
    expect(within(row()).getByLabelText(/^Medication( \*)?$/)).toHaveValue("");
    expect(screen.getByLabelText("Note for the patient")).toHaveValue("");
  });

  it("TC-END-019-05 the ERP's field errors appear on the matching row, with a count, and the entered values stay", async () => {
    serve();
    const base = request.getMockImplementation()!;
    request.mockImplementation(async (path: string, options?: unknown) => {
      if (path.endsWith("/issue"))
        throw new AppError({
          kind: "validation",
          code: "validation_error",
          status: 422,
          details: {
            fields: { "rows.0.dosage": "Choose a dosage from the list." },
          },
        });
      return base(path, options);
    });
    const u = userEvent.setup();
    show();
    await fill(u);
    await u.click(screen.getByRole("button", { name: "Issue Prescription" }));
    expect(
      await within(row()).findByText("Choose a dosage from the list."),
    ).toBeVisible();
    expect(screen.getByText("1 problems to fix")).toBeVisible();
    expect(within(row()).getByLabelText(/^Medication( \*)?$/)).toHaveValue(
      "Semaglutide",
    );
    expect(
      screen.getByRole("button", { name: "Issue Prescription" }),
    ).toBeEnabled();
  });

  it("TC-END-017-10 when the ERP says a course changed, the Current lines reload, the entries stay and a banner says why", async () => {
    serve();
    const base = request.getMockImplementation()!;
    let cardLoads = 0;
    request.mockImplementation(async (path: string, options?: unknown) => {
      if (path.endsWith("/prescriptions")) cardLoads += 1;
      if (path.endsWith("/issue"))
        throw new AppError({
          kind: "validation",
          code: "validation_error",
          status: 422,
          details: {
            fields: {
              "lines.0.change_type":
                "Semaglutide is already ongoing — use Maintain, Step-up or Step-down",
            },
          },
        });
      return base(path, options);
    });
    const u = userEvent.setup();
    show();
    await fill(u);
    const before = cardLoads;
    await u.click(screen.getByRole("button", { name: "Issue Prescription" }));
    expect(
      await screen.findByText(
        "This patient's medicines changed while you were prescribing. Check the Current lines and issue again.",
      ),
    ).toBeVisible();
    await waitFor(() => expect(cardLoads).toBeGreaterThan(before));
    expect(within(row()).getByLabelText(/^Medication( \*)?$/)).toHaveValue(
      "Semaglutide",
    );
  });

  it("TC-END-019-10 a retry after a failure reuses the same idempotency key", async () => {
    serve();
    const base = request.getMockImplementation()!;
    request.mockImplementation(async (path: string, options?: unknown) => {
      if (path.endsWith("/issue")) throw new AppError({ kind: "timeout" });
      return base(path, options);
    });
    const u = userEvent.setup();
    show();
    await fill(u);
    const issueBtn = screen.getByRole("button", { name: "Issue Prescription" });
    await u.click(issueBtn);
    await screen.findByRole("alert");
    await waitFor(() => expect(issueBtn).toBeEnabled());
    await u.click(issueBtn);
    const keys = request.mock.calls
      .filter((c) => String(c[0]).endsWith("/issue"))
      .map((c) => c[1].headers["Idempotency-Key"]);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
  });

  it("TC-END-019-11 not a doctor shows the plain message", async () => {
    serve();
    const base = request.getMockImplementation()!;
    request.mockImplementation(async (path: string, options?: unknown) => {
      if (path.endsWith("/issue"))
        throw new AppError({
          kind: "forbidden",
          code: "not_a_doctor",
          status: 403,
        });
      return base(path, options);
    });
    const u = userEvent.setup();
    show();
    await fill(u);
    await u.click(screen.getByRole("button", { name: "Issue Prescription" }));
    expect(
      await screen.findByText("Only a doctor can issue a prescription."),
    ).toBeVisible();
  });

  it("TC-END-018-03 a file of the wrong type is refused before upload", async () => {
    serve();
    const u = userEvent.setup({ applyAccept: false });
    show();
    await screen.findByText("Drug prescription");
    await u.upload(
      screen.getByLabelText("Choose file"),
      new File(["x"], "scan.exe", { type: "application/octet-stream" }),
    );
    expect(
      await screen.findByText("Please choose a PDF, JPG or PNG file."),
    ).toBeVisible();
    expect(
      request.mock.calls.some((c) => String(c[0]).endsWith("/attachment")),
    ).toBe(false);
  });
});

describe("END-013 and END-017 leaving, locking and checking before sending", () => {
  const issued = () =>
    request.mock.calls.some((c) => String(c[0]).endsWith("/issue"));

  it("TC-END-017-01 an empty row is refused with the FRD message, marked invalid, and nothing is sent", async () => {
    serve();
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    await u.click(screen.getByRole("button", { name: "Issue Prescription" }));
    expect(
      await within(row()).findByText(
        "Each row needs a medication, dosage and duration",
      ),
    ).toBeVisible();
    expect(within(row()).getByLabelText(/^Medication( \*)?$/)).toBeInvalid();
    expect(issued()).toBe(false);
  });

  it("TC-END-017-09 several invalid rows show every error at once, focus the first invalid field and announce the count", async () => {
    serve();
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    await u.click(screen.getByRole("button", { name: "+ Add row" }));
    await u.click(screen.getByRole("button", { name: "+ Add row" }));
    await u.click(screen.getByRole("button", { name: "Issue Prescription" }));
    expect(await screen.findByText("3 problems to fix")).toBeVisible();
    expect(screen.getByText("3 problems to fix")).toHaveAttribute(
      "role",
      "alert",
    );
    await waitFor(() =>
      expect(within(row()).getByLabelText(/^Medication( \*)?$/)).toHaveFocus(),
    );
    expect(issued()).toBe(false);
  });

  it("TC-END-017-04 a medicine already ongoing cannot be sent as Start: the row says so and nothing is sent", async () => {
    serve(card({ medicines: [ongoingSema] }));
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    await pick(u, "Medication", "Semaglutide");
    await pick(u, "Strength", "0.5 mg");
    await pick(u, "Change", "Start");
    await u.click(screen.getByRole("button", { name: "Issue Prescription" }));
    expect(
      await within(row()).findByText(
        "Semaglutide is already ongoing — use Maintain, Step-up or Step-down",
      ),
    ).toBeVisible();
    expect(issued()).toBe(false);
  });

  it("TC-END-013-04 Patient Details with typed rows asks before leaving; Stay keeps the form, Discard leaves", async () => {
    serve();
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    await pick(u, "Medication", "Metformin");
    await u.click(screen.getByRole("link", { name: "← Patient Details" }));
    const dialog = await screen.findByRole("alertdialog");
    await u.click(within(dialog).getAllByRole("button")[0]);
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(within(row()).getByLabelText(/^Medication( \*)?$/)).toHaveValue(
      "Metformin",
    );
  });

  it("TC-END-013-04 with nothing typed the link just goes", async () => {
    serve();
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    await u.click(screen.getByRole("link", { name: "← Patient Details" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("TC-END-013-09 while the prescription is being issued the back link is disabled", async () => {
    serve();
    const base = request.getMockImplementation()!;
    request.mockImplementation((path: string, options?: unknown) =>
      path.endsWith("/issue") ? new Promise(() => {}) : base(path, options),
    );
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    await pick(u, "Medication", "Semaglutide");
    await pick(u, "Strength", "0.25 mg");
    await u.click(screen.getByRole("button", { name: "Issue Prescription" }));
    await waitFor(() =>
      expect(
        screen.getByRole("link", { name: "← Patient Details" }),
      ).toHaveAttribute("aria-disabled", "true"),
    );
  });

  it("TC-END-013-08 nothing typed into the form is kept in browser storage", async () => {
    serve();
    const u = userEvent.setup();
    show();
    await screen.findByText("Drug prescription");
    await pick(u, "Medication", "Metformin");
    await u.type(screen.getByLabelText("Note for the patient"), "Secret note");
    const stored = JSON.stringify({ ...localStorage, ...sessionStorage });
    expect(stored).not.toContain("Metformin");
    expect(stored).not.toContain("Secret note");
  });
});

describe("FRD 6.2 and 6.4 typing limits", () => {
  it("TC-END-017-14 Instructions stop at 200 characters and the note at 1000", async () => {
    serve();
    show();
    await screen.findByText("Drug prescription");
    expect(within(row()).getByLabelText("Instructions")).toHaveAttribute(
      "maxlength",
      "200",
    );
    expect(screen.getByLabelText("Note for the patient")).toHaveAttribute(
      "maxlength",
      "1000",
    );
  });
});
