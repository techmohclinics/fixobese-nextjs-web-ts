import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import AppointmentDetailsDialog from "@/components/appointments/appointment-details-dialog";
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

const erp = (over: object = {}) => ({
  appointment: "HLC-APP-1",
  patient: { id: "FXO-0012", name: "Rohan Desai", mobile: "+919876543210" },
  service: "Follow-up",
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
    mode: "in_person",
    clinic: { id: "T1", name: "Fixobese Surat" },
    link: null,
  },
  booked_by: "Clinic",
  status: "Booked",
  patient_can_change: null,
  same_visit: null,
  cancelled: null,
  history: [
    {
      at: "2099-12-01T06:00:00.000Z",
      by: "Priya Shah",
      through: "portal",
      action: "Booked",
      from_status: null,
      to_status: "Booked",
      from_time: null,
      to_time: "2099-12-15T05:30:00.000Z",
    },
  ],
  ...over,
});
const PAST = "2020-01-10T05:30:00.000Z";
const serve = (over: object = {}) =>
  request.mockImplementation(
    async (path: string, init?: { method?: string }) =>
      init?.method === "POST"
        ? { data: { outcome: "x" } }
        : { data: mapAppointmentDetail(erp(over)) },
  );
const show = (props: object = {}) =>
  renderWithProviders(
    <AppointmentDetailsDialog
      appointmentId="HLC-APP-1"
      canBook
      onClose={() => {}}
      {...props}
    />,
  );
const posts = () => request.mock.calls.filter((c) => c[1]?.method === "POST");

describe("ADM-055 appointment details", () => {
  it("TC-ADM-055-01 shows patient, practitioner card with full date and length, clinic and booked by", async () => {
    serve();
    show();
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText("Rohan Desai")).toBeVisible();
    expect(within(dialog).getByText("Endocrinologist · Dr Rao")).toBeVisible();
    expect(within(dialog).getByText("Tue, 15 Dec 2099")).toBeVisible();
    expect(
      within(dialog).getByText(/11:00 AM · in \d+ days · 30 min/),
    ).toBeVisible();
    expect(within(dialog).getByText("Fixobese Surat")).toBeVisible();
    expect(within(dialog).getByText("Clinic")).toBeVisible();
    expect(request.mock.calls[0][0]).toBe("/api/appointments/HLC-APP-1");
  });

  it("TC-ADM-055-02 an online visit shows the video call row, or 'Link not added yet'", async () => {
    const online = (link: object | null) => ({
      mode: "online",
      clinic: { id: "T1", name: "S" },
      link,
    });
    serve({
      attend: online({
        provider: "google_meet",
        url: "https://meet.google.com/abc-defg-hij",
      }),
    });
    show();
    expect(
      await screen.findByText(
        "Video call · Google Meet · https://meet.google.com/abc-defg-hij",
      ),
    ).toBeVisible();
    cleanup();
    serve({ attend: online(null) });
    show();
    expect(await screen.findByText("Link not added yet")).toBeVisible();
  });

  it("TC-ADM-055-03 a past booked visit offers the outcome buttons; a future one does not", async () => {
    serve({ starts_at: PAST });
    show();
    expect(
      await screen.findByRole("button", { name: "Mark Completed" }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Mark Didn't Attend" }),
    ).toBeVisible();
    cleanup();
    serve();
    show();
    await screen.findByText("Rohan Desai");
    expect(screen.queryByRole("button", { name: "Mark Completed" })).toBeNull();
  });

  it("TC-ADM-055-04 a cancelled visit shows who cancelled and the reason", async () => {
    serve({
      status: "Cancelled",
      cancelled: { by: "Clinic", reason: "Doctor unavailable" },
    });
    show();
    expect(
      await screen.findByText(/Cancelled by Clinic · Doctor unavailable/),
    ).toBeVisible();
  });

  it("TC-ADM-055-05 the history is in time order, with from and to for a move and 'Staff' when no name", async () => {
    serve({
      history: [
        {
          at: "2099-12-05T07:00:00.000Z",
          by: null,
          through: "app",
          action: "Changed",
          from_time: "2099-12-15T05:30:00.000Z",
          to_time: "2099-12-17T05:30:00.000Z",
        },
        {
          at: "2099-12-01T06:00:00.000Z",
          by: "Priya Shah",
          through: "portal",
          action: "Booked",
          from_time: null,
          to_time: "2099-12-15T05:30:00.000Z",
        },
      ],
    });
    show();
    const items = await screen.findAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Booked · Priya Shah");
    expect(items[1]).toHaveTextContent(
      "Changed in the app: 15 Dec · 11:00 AM → 17 Dec · 11:00 AM · Staff",
    );
  });

  it("TC-ADM-055-06 Call the patient shows the mobile number", async () => {
    serve();
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: "Call the patient" }),
    );
    expect(screen.getByText("+919876543210")).toBeVisible();
  });

  it("TC-ADM-055-07 a visit outside the user's scope shows the not-found text", async () => {
    request.mockRejectedValue(new AppError({ kind: "not_found", status: 404 }));
    show();
    expect(
      await screen.findByText("We couldn't find what you were looking for."),
    ).toBeVisible();
  });

  it("TC-ADM-055-08 without appointment.book the details are readable and no outcome buttons show", async () => {
    serve({ starts_at: PAST });
    show({ canBook: false });
    await screen.findByText("Rohan Desai");
    expect(screen.queryByRole("button", { name: "Mark Completed" })).toBeNull();
  });
});

describe("ADM-056 record outcome", () => {
  it("TC-ADM-056-01 choosing Completed and confirming sends the outcome, then reloads the visit", async () => {
    serve({ starts_at: PAST });
    const changed = vi.fn();
    show({ onChanged: changed });
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Mark Completed" }),
    );
    expect(screen.getByText("Record outcome")).toBeVisible();
    await u.click(screen.getByRole("button", { name: "Save outcome" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][0]).toBe("/api/appointments/HLC-APP-1/outcome");
    expect(posts()[0][1].body).toEqual({ outcome: "Completed" });
    expect(posts()[0][1].headers["Idempotency-Key"]).toBeTruthy();
    await waitFor(() => expect(changed).toHaveBeenCalled());
  });

  it("TC-ADM-056-04 on a visit already marked Completed the other outcome is offered and sends replaces", async () => {
    serve({ starts_at: PAST, status: "Completed" });
    show();
    const u = userEvent.setup();
    expect(screen.queryByRole("button", { name: "Mark Completed" })).toBeNull();
    await u.click(
      await screen.findByRole("button", { name: "Mark Didn't Attend" }),
    );
    expect(
      screen.getByText(
        "This visit is already marked Completed. Saving will change it to Didn't attend.",
      ),
    ).toBeVisible();
    await u.click(screen.getByRole("button", { name: "Save outcome" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toEqual({
      outcome: "Didn't Attend",
      replaces: "Completed",
    });
  });

  it("TC-ADM-056-05 an outcome recorded meanwhile shows the current outcome and refreshes the visit", async () => {
    let reads = 0;
    request.mockImplementation(
      async (_p: string, init?: { method?: string }) => {
        if (init?.method === "POST")
          throw new AppError({
            kind: "conflict",
            status: 409,
            code: "outcome_recorded",
            details: { current: "Completed" },
          });
        reads += 1;
        return {
          data: mapAppointmentDetail(
            erp({
              starts_at: PAST,
              status: reads > 1 ? "Completed" : "Booked",
            }),
          ),
        };
      },
    );
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Mark Completed" }),
    );
    await u.click(screen.getByRole("button", { name: "Save outcome" }));
    expect(
      await screen.findByText("An outcome is already recorded: Completed."),
    ).toBeVisible();
    await waitFor(() => expect(reads).toBe(2));
  });

  it("TC-ADM-056-06 a cancelled visit shows no outcome buttons", async () => {
    serve({
      starts_at: PAST,
      status: "Cancelled",
      cancelled: { by: "App", reason: null },
    });
    show();
    await screen.findByText(/Cancelled by/);
    expect(screen.queryByRole("button", { name: /Mark/ })).toBeNull();
  });

  it("TC-ADM-056-07 a double click on Save sends one request", async () => {
    let release: () => void = () => {};
    request.mockImplementation(
      async (_p: string, init?: { method?: string }) => {
        if (init?.method === "POST")
          await new Promise<void>((r) => (release = r));
        return { data: mapAppointmentDetail(erp({ starts_at: PAST })) };
      },
    );
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Mark Completed" }),
    );
    const save = screen.getByRole("button", { name: "Save outcome" });
    await u.dblClick(save);
    expect(posts()).toHaveLength(1);
    release();
  });
});
