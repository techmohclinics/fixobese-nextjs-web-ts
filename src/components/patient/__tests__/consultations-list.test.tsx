import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import ConsultationsList from "@/components/patient/consultations-list";
import { mapConsultations } from "@/lib/consultations";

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
  vi.restoreAllMocks();
});

const NOW = new Date("2026-12-08T04:00:00Z"); // 09:30 in Asia/Kolkata
const row = (over: object = {}) => ({
  appointment: "A1",
  starts_at: "2026-12-08T03:30:00Z",
  minutes: 30,
  patient: { id: "FXO-0012", name: "Rohan Desai" },
  mode: "online",
  link: { url: null, provider: "zoom" },
  link_pending: false,
  status: "Due now",
  can_mark_attended: true,
  service: "Follow-up",
  ...over,
});
const list = (
  today: object[],
  upcoming: object[] = [],
  count = upcoming.length,
) => ({
  data: mapConsultations({
    today: { count: today.length, rows: today, empty: null },
    upcoming: { count, page: 1, page_size: 25, rows: upcoming, empty: null },
  }),
});
const show = (role: "endocrinologist" | "dietitian" = "endocrinologist") =>
  renderWithProviders(
    <ConsultationsList now={() => NOW} openTemplate="/p/{id}" role={role} />,
  );

describe("SHR-010 consultations", () => {
  it("TC-SHR-010-01 headings carry the server counts, not the page size", async () => {
    request.mockResolvedValue(
      list(
        [row()],
        [
          row({
            appointment: "U1",
            starts_at: "2026-12-14T04:30:00Z",
            status: "Booked",
            can_mark_attended: false,
          }),
        ],
        12,
      ),
    );
    show();
    expect(await screen.findByRole("heading", { name: /Today/ })).toBeVisible();
    expect(screen.getByLabelText("12 consultations")).toBeVisible();
    expect(screen.getByLabelText("1 consultations")).toBeVisible();
  });

  it("TC-SHR-010-02 shows the Today time with duration, and the Upcoming day, time and duration", async () => {
    request.mockResolvedValue(
      list(
        [row()],
        [
          row({
            appointment: "U1",
            starts_at: "2026-12-14T04:30:00Z",
            status: "Booked",
            can_mark_attended: false,
          }),
        ],
      ),
    );
    show();
    await screen.findByText("09:00");
    expect(screen.getAllByText("30 min")).toHaveLength(2);
    expect(screen.getByText("Mon 14 Dec · 10:00")).toBeVisible();
  });

  it("TC-SHR-010-04 in clinic, join with provider, link pending", async () => {
    request.mockResolvedValue(
      list([
        row({
          appointment: "a",
          mode: "in_person",
          link: null,
          can_mark_attended: false,
        }),
        row({ appointment: "b", link: { provider: "google_meet" } }),
        row({ appointment: "c", link: null, link_pending: true }),
      ]),
    );
    show();
    await screen.findByText("In clinic");
    expect(
      screen.getByRole("button", { name: /Join online consultation/ }),
    ).toHaveTextContent("Join · Google Meet");
    expect(screen.getByText("Link pending")).toBeVisible();
  });

  it("TC-SHR-010-05 relative status: Due now, minutes, hours, days, Attended", async () => {
    const at = (min: number) =>
      new Date(NOW.getTime() + min * 60_000).toISOString();
    request.mockResolvedValue(
      list(
        [
          row({
            appointment: "a",
            status: "Attended",
            can_mark_attended: false,
          }),
          row({
            appointment: "b",
            starts_at: at(90),
            status: "Booked",
            can_mark_attended: false,
          }),
          row({
            appointment: "c",
            starts_at: at(25),
            status: "Booked",
            can_mark_attended: false,
          }),
        ],
        [
          row({
            appointment: "d",
            starts_at: at(6 * 1440 + 30),
            status: "Booked",
            can_mark_attended: false,
          }),
          row({
            appointment: "e",
            starts_at: at(1440 + 30),
            status: "Booked",
            can_mark_attended: false,
          }),
        ],
      ),
    );
    show();
    await screen.findByText("Attended");
    expect(screen.getByText("in 1 h 30 min")).toBeVisible();
    expect(screen.getByText("in 25 min")).toBeVisible();
    expect(screen.getByText("in 6 days")).toBeVisible();
    expect(screen.getByText("in 1 day")).toBeVisible();
  });

  it("TC-SHR-010-31 status and mode are badges: Attended green, Due now amber, a future time neutral, Link pending amber, In clinic neutral", async () => {
    const at = (min: number) =>
      new Date(NOW.getTime() + min * 60_000).toISOString();
    request.mockResolvedValue(
      list(
        [
          row({
            appointment: "a",
            mode: "in_person",
            link: null,
            status: "Attended",
            can_mark_attended: false,
          }),
          row({ appointment: "b", link: null, link_pending: true }),
        ],
        [
          row({
            appointment: "c",
            starts_at: at(25),
            status: "Booked",
            can_mark_attended: false,
          }),
        ],
      ),
    );
    show();
    const badge = async (text: string) =>
      (await screen.findByText(text)).closest("span") as HTMLElement;
    expect(await badge("Attended")).toHaveClass("bg-success-soft");
    expect(await badge("Due now")).toHaveClass("bg-warning-soft");
    expect(await badge("Link pending")).toHaveClass("bg-warning-soft");
    expect(await badge("in 25 min")).toHaveClass("bg-secondary");
    expect(await badge("In clinic")).toHaveClass("bg-secondary");
  });

  it("TC-SHR-010-06 Join asks the server, opens the link in a new tab with noopener and noreferrer", async () => {
    request.mockResolvedValueOnce(list([row()]));
    request.mockResolvedValueOnce({
      data: { url: "https://us02web.zoom.us/j/1", provider: "zoom" },
    });
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const u = userEvent.setup();
    show();
    await u.click(
      await screen.findByRole("button", { name: /Join online consultation/ }),
    );
    await waitFor(() => expect(open).toHaveBeenCalled());
    expect(open).toHaveBeenCalledWith(
      "https://us02web.zoom.us/j/1",
      "_blank",
      "noopener,noreferrer",
    );
    expect(request.mock.calls[1][0]).toBe("/api/consultations/A1/join");
  });

  it("TC-SHR-010-08 a link the server rejects opens nothing and shows an error", async () => {
    request.mockResolvedValueOnce(list([row()]));
    request.mockRejectedValueOnce(
      new AppError({ kind: "conflict", code: "link_rejected", status: 409 }),
    );
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const u = userEvent.setup();
    show();
    await u.click(
      await screen.findByRole("button", { name: /Join online consultation/ }),
    );
    expect(await screen.findByRole("alert")).toBeVisible();
    expect(open).not.toHaveBeenCalled();
  });

  it("TC-SHR-010-09 Open goes to the role's target; the dietitian template is the same component", async () => {
    request.mockResolvedValue(list([row()]));
    show("dietitian");
    const link = await screen.findByRole("link", { name: "Open Rohan Desai" });
    expect(link).toHaveAttribute("href", "/p/FXO-0012");
    expect(screen.getByText(/Your dietitian visits/)).toBeVisible();
  });

  it("TC-SHR-010-10 Mark attended sends an idempotency key, then shows Attended and removes the button", async () => {
    request.mockResolvedValueOnce(list([row()]));
    request.mockResolvedValueOnce({ data: { status: "ATTENDED" } });
    const u = userEvent.setup();
    show();
    await u.click(
      await screen.findByRole("button", {
        name: /Mark consultation with Rohan Desai/,
      }),
    );
    await screen.findByText("Attended");
    expect(
      screen.queryByRole("button", { name: /Mark consultation/ }),
    ).toBeNull();
    expect(request.mock.calls[1][1].headers["Idempotency-Key"]).toBeTruthy();
  });

  it("TC-SHR-010-11 Upcoming visits have no Mark attended; a not-started refusal shows the mapped message", async () => {
    request.mockResolvedValueOnce(
      list(
        [row()],
        [
          row({
            appointment: "U1",
            starts_at: "2026-12-14T04:30:00Z",
            status: "Booked",
            can_mark_attended: true,
          }),
        ],
      ),
    );
    request.mockRejectedValueOnce(
      new AppError({
        kind: "conflict",
        code: "visit_not_started",
        status: 409,
      }),
    );
    const u = userEvent.setup();
    show();
    const buttons = await screen.findAllByRole("button", {
      name: /Mark consultation/,
    });
    expect(buttons).toHaveLength(1);
    await u.click(buttons[0]);
    expect(
      await screen.findByText(
        "You can only mark today's or past visits as attended.",
      ),
    ).toBeVisible();
  });

  it("TC-SHR-010-14 empty lists say so", async () => {
    request.mockResolvedValue(list([], []));
    show();
    expect(await screen.findByText("No consultations today.")).toBeVisible();
    expect(screen.getByText("No upcoming consultations.")).toBeVisible();
  });

  it("TC-SHR-010-19 a failed load shows an error with Try again", async () => {
    request.mockRejectedValueOnce(new AppError({ kind: "network" }));
    request.mockResolvedValue(list([row()]));
    const u = userEvent.setup();
    show();
    await screen.findByRole("alert");
    await u.click(
      within(screen.getByRole("alert")).getByRole("button", {
        name: /try again/i,
      }),
    );
    expect(await screen.findByText("Rohan Desai")).toBeVisible();
  });
});

describe("guide v5 consultations", () => {
  it("TC-SHR-010-30 a visit shows what it counts against under the patient's name", async () => {
    request.mockResolvedValue(
      list([row({ uses: "2 of 3 endocrinologist visits", trial: false })]),
    );
    show();
    expect(await screen.findByText("Rohan Desai")).toBeVisible();
    expect(screen.getByText("2 of 3 endocrinologist visits")).toBeVisible();
  });
});
