import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import WellbeingFlagsList from "@/components/patient/wellbeing-flags-list";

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

const flag = (over: object = {}) => ({
  id: "WF-1",
  patientId: "FXO-0012",
  patientName: "Anita Shah",
  clinic: "Fixobese Surat",
  since: "2026-12-05",
  escalated: true,
  hunger: "UP",
  mood: "BAD",
  entries: [{ reason: "Persistent nausea", days: 3 }],
  medicines: [{ name: "Semaglutide", dose: "1.0 mg · Once a week" }],
  ...over,
});
const list = (rows: object[], total = rows.length) => ({
  data: { page: 1, pageSize: 20, total, rows },
});
const show = (canAction = true) =>
  renderWithProviders(
    <WellbeingFlagsList canAction={canAction} openTemplate="/patients/{id}" />,
  );

describe("END-025 wellbeing flags list", () => {
  it("TC-END-025-01 shows the subtitle and the five columns", async () => {
    request.mockResolvedValue(list([flag()]));
    show();
    await screen.findByText("Anita Shah");
    expect(
      screen.getByText(
        "Red-flagged side-effects, hunger and mood from assigned patients",
      ),
    ).toBeVisible();
    expect(
      screen.getAllByRole("columnheader").map((h) => h.textContent),
    ).toEqual([
      "Patient",
      "Entry",
      "Hunger / Mood",
      "Since",
      "Current Medication",
      "Actions",
    ]);
  });

  it("TC-END-025-02 a row shows clinic, the escalated badge, the entry with its days, hunger, mood, the date and the medicine", async () => {
    request.mockResolvedValue(list([flag()]));
    show();
    await screen.findByText("Anita Shah");
    expect(screen.getByText("Fixobese Surat")).toBeVisible();
    expect(screen.getByText("Escalated by front desk")).toBeVisible();
    expect(screen.getByText("Persistent nausea · 3 days")).toBeVisible();
    expect(screen.getByText("Hunger: Up")).toBeVisible();
    expect(screen.getByText("Mood: Bad")).toBeVisible();
    expect(screen.getByText("05 Dec")).toBeVisible();
    expect(screen.getByText("Semaglutide 1.0 mg · Once a week")).toBeVisible();
  });

  it("TC-END-025-03 a mood-only flag shows the reason as sent; no medicine shows a dash; one day reads '1 day'", async () => {
    request.mockResolvedValue(
      list([
        flag({
          escalated: false,
          entries: [
            { reason: "Very bad mood", days: 0 },
            { reason: "Headache", days: 1 },
          ],
          medicines: [],
          hunger: null,
          mood: "GOOD",
        }),
      ]),
    );
    show();
    await screen.findByText("Very bad mood");
    expect(screen.getByText("Headache · 1 day")).toBeVisible();
    expect(screen.queryByText("Escalated by front desk")).toBeNull();
    expect(screen.getByText("Hunger: —")).toBeVisible();
  });

  it("TC-END-025-04 no flags shows the empty text", async () => {
    request.mockResolvedValue(list([]));
    show();
    expect(await screen.findByText("No open wellbeing flags.")).toBeVisible();
  });

  it("TC-END-025-08 a failed load shows an error with Try again", async () => {
    request.mockRejectedValueOnce(new AppError({ kind: "network" }));
    request.mockResolvedValue(list([flag()]));
    const u = userEvent.setup();
    show();
    expect(await screen.findByRole("alert")).toBeVisible();
    await u.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Anita Shah")).toBeVisible();
  });
});

describe("END-026 flag actions", () => {
  it("TC-END-026-01 Review opens the patient's details", async () => {
    request.mockResolvedValue(list([flag()]));
    show();
    const link = await screen.findByRole("link", {
      name: "Review flag for Anita Shah",
    });
    expect(link).toHaveAttribute("href", "/patients/FXO-0012");
  });

  it("TC-END-026-02 Mark Actioned asks first: Cancel sends nothing, Confirm sends one request and the row goes after the answer", async () => {
    request.mockResolvedValueOnce(
      list([flag(), flag({ id: "WF-2", patientName: "Ravi Iyer" })]),
    );
    request.mockResolvedValueOnce({ data: { actioned: true } });
    const u = userEvent.setup();
    show();
    await screen.findByText("Anita Shah");
    await u.click(
      screen.getByRole("button", {
        name: "Mark flag for Anita Shah as actioned",
      }),
    );
    const dialog = await screen.findByRole("alertdialog");
    expect(
      within(dialog).getByText("Mark this flag as actioned for Anita Shah?"),
    ).toBeVisible();
    await u.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(request).toHaveBeenCalledTimes(1);
    await u.click(
      screen.getByRole("button", {
        name: "Mark flag for Anita Shah as actioned",
      }),
    );
    await u.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Confirm",
      }),
    );
    await waitFor(() => expect(screen.queryByText("Anita Shah")).toBeNull());
    expect(screen.getByText("Ravi Iyer")).toBeVisible();
    expect(request.mock.calls[1]).toEqual([
      "/api/wellbeing-flags/action",
      { method: "POST", body: { flag: "WF-1" } },
    ]);
  });

  it("TC-END-026-05 someone else already actioned it: the row goes and the message says so", async () => {
    request.mockResolvedValueOnce(list([flag()]));
    request.mockRejectedValueOnce(
      new AppError({ kind: "conflict", code: "already_actioned", status: 409 }),
    );
    const u = userEvent.setup();
    show();
    await screen.findByText("Anita Shah");
    await u.click(screen.getByRole("button", { name: /as actioned/ }));
    await u.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Confirm",
      }),
    );
    expect(
      await screen.findByText("This flag was already actioned."),
    ).toBeVisible();
    expect(screen.queryByText("Anita Shah")).toBeNull();
  });

  it("TC-END-026-08 a failed action keeps the row and shows an error", async () => {
    request.mockResolvedValueOnce(list([flag()]));
    request.mockRejectedValueOnce(new AppError({ kind: "network" }));
    const u = userEvent.setup();
    show();
    await screen.findByText("Anita Shah");
    await u.click(screen.getByRole("button", { name: /as actioned/ }));
    await u.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Confirm",
      }),
    );
    expect(await screen.findByRole("alert")).toBeVisible();
    expect(screen.getByText("Anita Shah")).toBeVisible();
  });

  it("TC-END-026-09 without the capability there is no Mark Actioned button", async () => {
    request.mockResolvedValue(list([flag()]));
    show(false);
    await screen.findByText("Anita Shah");
    expect(screen.queryByRole("button", { name: /as actioned/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Review flag/ })).toBeVisible();
  });
});
