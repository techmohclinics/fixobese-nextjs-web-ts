import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import AfterCounsellingCard from "@/components/callbacks/after-counselling-card";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
vi.mock("@/components/appointments/book-appointment-dialog", () => ({
  default: (p: {
    clinicId?: string;
    patient?: { id: string };
    onOpenChange: (o: boolean) => void;
  }) => (
    <div role="dialog">
      booking {p.patient?.id} at {p.clinicId}
      <button onClick={() => p.onOpenChange(false)} type="button">
        close booking
      </button>
    </div>
  ),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const row = (id: string, booked = false) => ({
  patient: id,
  name: `Patient ${id}`,
  clinic: "T1",
  sessionAt: "2099-12-15T05:30:00.000Z",
  booked,
});
const answer = (rows: object[], total = rows.length, page = 1) => ({
  data: { rows, total, page },
});

describe("ADM-070 after the counselling session", () => {
  it("TC-ADM-070-01 each row shows name, ID, clinic, session and Book appointments", async () => {
    request.mockResolvedValue(answer([row("FXO-1")]));
    renderWithProviders(<AfterCounsellingCard />);
    const tr = (await screen.findByText("Patient FXO-1")).closest("tr")!;
    expect(tr).toHaveTextContent("FXO-1");
    expect(tr).toHaveTextContent("T1");
    expect(tr).toHaveTextContent("15 Dec");
    expect(
      screen.getByRole("button", { name: "Book appointments" }),
    ).toBeVisible();
  });

  it("TC-ADM-070-02 a patient with appointments booked shows the badge, not the button", async () => {
    request.mockResolvedValue(answer([row("FXO-2", true)]));
    renderWithProviders(<AfterCounsellingCard />);
    expect(await screen.findByText("Appointments booked")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Book appointments" }),
    ).toBeNull();
  });

  it("TC-ADM-070-03 Book opens the dialog for that patient and clinic, and closing it reloads the card", async () => {
    request.mockResolvedValue(answer([row("FXO-3")]));
    const u = userEvent.setup();
    renderWithProviders(<AfterCounsellingCard />);
    await u.click(
      await screen.findByRole("button", { name: "Book appointments" }),
    );
    expect(await screen.findByRole("dialog")).toHaveTextContent(
      "booking FXO-3 at T1",
    );
    request.mockResolvedValue(answer([row("FXO-3", true)]));
    await u.click(screen.getByRole("button", { name: "close booking" }));
    expect(await screen.findByText("Appointments booked")).toBeVisible();
  });

  it("TC-ADM-070-05 a long list pages by 20 and shows the total", async () => {
    request.mockResolvedValue(answer([row("FXO-4")], 30));
    const u = userEvent.setup();
    renderWithProviders(<AfterCounsellingCard />);
    expect(await screen.findByText("1 of 30")).toBeVisible();
    request.mockResolvedValue(answer([row("FXO-5")], 30, 2));
    await u.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() =>
      expect(request.mock.calls.at(-1)![1].params).toMatchObject({
        page: 2,
        pageSize: 20,
      }),
    );
    expect(await screen.findByText("Patient FXO-5")).toBeVisible();
  });

  it("TC-ADM-070-06 nobody waiting says so", async () => {
    request.mockResolvedValue(answer([]));
    renderWithProviders(<AfterCounsellingCard />);
    expect(
      await screen.findByText(
        "No patients are waiting for their first appointments",
      ),
    ).toBeVisible();
  });

  it("TC-ADM-070-07 a 403 hides the card, another failure shows Try again", async () => {
    request.mockRejectedValueOnce(
      new AppError({ kind: "forbidden", status: 403 }),
    );
    renderWithProviders(<AfterCounsellingCard />);
    await waitFor(() =>
      expect(screen.queryByText("After the counselling session")).toBeNull(),
    );
    cleanup();
    request.mockRejectedValueOnce(
      new AppError({ kind: "server", status: 500 }),
    );
    renderWithProviders(<AfterCounsellingCard />);
    expect(
      await screen.findByRole("button", { name: /try again/i }),
    ).toBeVisible();
  });
});
