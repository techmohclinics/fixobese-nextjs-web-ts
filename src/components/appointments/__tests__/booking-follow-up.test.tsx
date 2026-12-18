import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { useBookingFollowUp } from "@/components/appointments/booking-follow-up";
import { mapAppointmentDetail } from "@/lib/appointments";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const detail = mapAppointmentDetail({
  appointment: "APT-1",
  patient: { id: "FXO-1", name: "Asha Patel", mobile: null },
  service: "Initial consultation",
  practitioner: {
    id: "P1",
    name: "Dr Rao",
    role: "Endocrinologist",
    service: "endocrinologist",
  },
  starts_at: "2099-12-15T05:30:00.000Z",
  ends_at: "2099-12-15T06:00:00.000Z",
  minutes: 30,
  attend: {
    mode: "online",
    clinic: { id: "T1", name: "Fixobese Surat" },
    link: null,
  },
  booked_by: "Clinic",
  status: "Booked",
  patient_can_change: null,
  same_visit: null,
  cancelled: null,
  history: [],
});

function Host({ onChanged }: { onChanged?: () => void }) {
  const follow = useBookingFollowUp({ canBook: true, onChanged });
  return (
    <>
      <button onClick={() => follow.viewDetails("APT-1")} type="button">
        open details
      </button>
      <button onClick={() => follow.addLink("APT-1")} type="button">
        open link
      </button>
      {follow.node}
    </>
  );
}

describe("ADM-063 booked screen follow-up from every booking entry point", () => {
  it("TC-ADM-063-12 View details opens the new visit's details, and Add meeting link opens the link dialog for it", async () => {
    request.mockResolvedValue({ data: detail });
    renderWithProviders(<Host />);
    const u = userEvent.setup();
    await u.click(screen.getByRole("button", { name: "open details" }));
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText("Asha Patel")).toBeVisible();
    expect(request.mock.calls[0][0]).toBe("/api/appointments/APT-1");
    await u.click(within(dialog).getByRole("button", { name: "Close dialog" }));
    await u.click(screen.getByRole("button", { name: "open link" }));
    const link = await screen.findByRole("dialog");
    expect(within(link).getByRole("textbox")).toBeVisible();
  });
});
