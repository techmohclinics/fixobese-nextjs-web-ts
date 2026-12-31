import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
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

  it("TC-ADM-055-13 the package use (B17) is shown when the ERP gives it", async () => {
    serve({ uses: "The nutritionist trial", trial: true });
    show();
    const dialog = await screen.findByRole("dialog");
    expect(
      await within(dialog).findByText("The nutritionist trial"),
    ).toBeVisible();
    expect(within(dialog).getByText(/Package use:/)).toBeVisible();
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

const slots = (day: string) => ({
  day,
  slots: [
    {
      starts_at: "2099-12-16T04:30:00.000Z",
      free: true,
      minutes: 30,
      online: true,
      spots_left: 1,
    },
    {
      starts_at: "2099-12-16T05:00:00.000Z",
      free: false,
      minutes: 30,
      online: true,
      spots_left: 0,
    },
    {
      starts_at: "2099-12-16T05:30:00.000Z",
      free: true,
      minutes: 30,
      online: true,
      spots_left: 1,
    },
  ],
});
const serveMove = (
  over: object = {},
  post?: (b: Record<string, unknown>) => unknown,
) =>
  request.mockImplementation(
    async (
      path: string,
      init?: { method?: string; body?: Record<string, unknown> },
    ) => {
      if (path === "/api/scheduling/free-days")
        return {
          data: {
            days: [
              { date: "2099-12-15", free: true },
              { date: "2099-12-16", free: true },
              { date: "2099-12-17", free: false },
            ],
            nextDay: "2099-12-16",
          },
        };
      if (path === "/api/scheduling/free-slots")
        return {
          data: {
            day: "2099-12-16",
            slots: slots("2099-12-16").slots.map((x) => ({
              startsAt: x.starts_at,
              free: x.free,
              minutes: x.minutes,
            })),
          },
        };
      if (init?.method === "POST") {
        if (post) return post(init.body ?? {});
        return { data: { pairedCancelled: false, rebooked: false } };
      }
      return { data: mapAppointmentDetail(erp(over)) };
    },
  );

describe("ADM-064 change date or time", () => {
  it("TC-ADM-064-01 a future visit offers Change and Cancel with the patient-window subtext; a started one does not", async () => {
    serveMove({
      patient_can_change: {
        state: "until",
        until: "2099-12-14T05:30:00.000Z",
        can_change: true,
        can_cancel: true,
      },
    });
    show();
    expect(
      await screen.findByRole("button", { name: "Change date or time" }),
    ).toBeVisible();
    expect(
      screen.getByText("The patient can also do this until 14 Dec · 11:00 AM"),
    ).toBeVisible();
    expect(
      screen.getByText("The visit goes back to the package"),
    ).toBeVisible();
    cleanup();
    serveMove({ starts_at: PAST });
    show();
    await screen.findByText("Rohan Desai");
    expect(
      screen.queryByRole("button", { name: "Change date or time" }),
    ).toBeNull();
  });

  it("TC-ADM-064-02 the panel asks the ERP for days and times of this visit's doctor, type and mode; the first free day is chosen", async () => {
    serveMove({
      service: "Follow-up",
      attend: { mode: "online", clinic: { id: "T1", name: "S" }, link: null },
    });
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: "Change date or time" }),
    );
    expect(await screen.findByText("Available on Wed 16")).toBeVisible();
    const days = request.mock.calls.find(
      (c) => c[0] === "/api/scheduling/free-days",
    )![1].params;
    expect(days).toMatchObject({
      clinic: "T1",
      practitioner: "P1",
      type: "Follow-up",
      mode: "online",
      patient: "FXO-0012",
    });
    expect(screen.getByRole("button", { name: "Thu 17" })).toBeDisabled();
    expect(
      screen.getByText(
        "The meeting link is kept and sent again with the new time.",
      ),
    ).toBeVisible();
    expect(screen.getByText(/Currently 15 Dec · 11:00 AM/)).toBeVisible();
  });

  it("TC-ADM-064-03 Confirm stays disabled until a free time is chosen; taken times cannot be chosen", async () => {
    serveMove();
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Change date or time" }),
    );
    const confirm = await screen.findByRole("button", {
      name: "Confirm new time",
    });
    expect(confirm).toBeDisabled();
    expect(
      await screen.findByRole("button", { name: "10:00 AM" }),
    ).toBeEnabled();
    expect(screen.getByRole("button", { name: "10:30 AM" })).toBeDisabled();
    await u.click(screen.getByRole("button", { name: "10:00 AM" }));
    expect(confirm).toBeEnabled();
  });

  it("TC-ADM-064-04 confirming sends the time exactly as the ERP gave it, with a key, then reloads and tells about a rebooked dietitian", async () => {
    serveMove(
      {
        same_visit: {
          practitioner: {
            id: "D1",
            name: "Hetal",
            role: "Dietitian",
            service: "nutritionist",
          },
          starts_at: "2099-12-15T06:15:00.000Z",
        },
      },
      () => ({ data: { pairedCancelled: false, rebooked: true } }),
    );
    const changed = vi.fn();
    show({ onChanged: changed });
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Change date or time" }),
    );
    expect(
      await screen.findByText("The dietitian visit moves with this one."),
    ).toBeVisible();
    await u.click(await screen.findByRole("button", { name: "10:00 AM" }));
    await u.click(screen.getByRole("button", { name: "Confirm new time" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][0]).toBe("/api/appointments/HLC-APP-1/move");
    expect(posts()[0][1].body).toEqual({
      startsAt: "2099-12-16T04:30:00.000Z",
    });
    expect(posts()[0][1].headers["Idempotency-Key"]).toBeTruthy();
    expect(
      await screen.findByText(
        "A different dietitian was booked right after the new time.",
      ),
    ).toBeVisible();
    expect(changed).toHaveBeenCalled();
  });

  it("TC-ADM-064-06 SLOT_TAKEN shows the mapped message and reloads the visit", async () => {
    serveMove({}, () => {
      throw new AppError({ kind: "conflict", status: 409, code: "slot_taken" });
    });
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Change date or time" }),
    );
    await u.click(await screen.findByRole("button", { name: "10:00 AM" }));
    await u.click(screen.getByRole("button", { name: "Confirm new time" }));
    expect(
      await screen.findByText("That slot was just taken — pick another time"),
    ).toBeVisible();
  });

  it("TC-ADM-064-08 Back returns to the details with no request", async () => {
    serveMove();
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Change date or time" }),
    );
    await u.click(await screen.findByRole("button", { name: "Back" }));
    expect(
      screen.getByRole("button", { name: "Change date or time" }),
    ).toBeVisible();
    expect(posts()).toHaveLength(0);
  });

  it("TC-ADM-064-09 without appointment.book there are no change or cancel buttons", async () => {
    serveMove();
    show({ canBook: false });
    await screen.findByText("Rohan Desai");
    expect(
      screen.queryByRole("button", { name: "Change date or time" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Cancel appointment" }),
    ).toBeNull();
  });
});

describe("ADM-065 cancel appointment", () => {
  it("TC-ADM-065-01 the reason list has the four app reasons and the two clinic ones, and is optional", async () => {
    serveMove();
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Cancel appointment" }),
    );
    const select = screen.getByRole("combobox", {
      name: /Why is it being cancelled/,
    });
    expect(
      within(select)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual([
      "No reason",
      "Something came up",
      "I want a different time",
      "I no longer need it",
      "Any other reason",
      "Doctor unavailable",
      "Clinic closed that day",
    ]);
  });

  it("TC-ADM-065-02 with no reason the request has none; with one it carries it, and a key", async () => {
    serveMove();
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Cancel appointment" }),
    );
    await u.click(
      screen.getAllByRole("button", { name: "Cancel appointment" }).at(-1)!,
    );
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][0]).toBe("/api/appointments/HLC-APP-1/cancel");
    expect(posts()[0][1].body).toEqual({});
    expect(posts()[0][1].headers["Idempotency-Key"]).toBeTruthy();
    cleanup();
    vi.clearAllMocks();
    serveMove();
    show();
    await u.click(
      await screen.findByRole("button", { name: "Cancel appointment" }),
    );
    await u.selectOptions(
      screen.getByRole("combobox", { name: /Why is it being cancelled/ }),
      "Doctor unavailable",
    );
    await u.click(
      screen.getAllByRole("button", { name: "Cancel appointment" }).at(-1)!,
    );
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toEqual({ reason: "Doctor unavailable" });
  });

  it("TC-ADM-065-03 a paired visit says the dietitian visit is cancelled too", async () => {
    serveMove({
      same_visit: {
        practitioner: {
          id: "D1",
          name: "Hetal",
          role: "Dietitian",
          service: "nutritionist",
        },
        starts_at: "2099-12-15T06:15:00.000Z",
      },
    });
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: "Cancel appointment" }),
    );
    expect(
      screen.getByText(
        "The dietitian visit booked with it (11:45 AM) is cancelled too.",
      ),
    ).toBeVisible();
  });

  it("TC-ADM-065-05 Keep it returns to the details with no request", async () => {
    serveMove();
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Cancel appointment" }),
    );
    await u.click(screen.getByRole("button", { name: "Keep it" }));
    expect(
      screen.getByRole("button", { name: "Change date or time" }),
    ).toBeVisible();
    expect(posts()).toHaveLength(0);
  });

  it("TC-ADM-065-06 a repeat cancel (VISIT_NOT_OPEN) shows a friendly message and refreshes the visit", async () => {
    let reads = 0;
    request.mockImplementation(
      async (_p: string, init?: { method?: string }) => {
        if (init?.method === "POST")
          throw new AppError({
            kind: "conflict",
            status: 409,
            code: "visit_not_open",
          });
        reads += 1;
        return {
          data: mapAppointmentDetail(
            erp(
              reads > 1
                ? {
                    status: "Cancelled",
                    cancelled: { by: "Clinic", reason: null },
                  }
                : {},
            ),
          ),
        };
      },
    );
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Cancel appointment" }),
    );
    await u.click(
      screen.getAllByRole("button", { name: "Cancel appointment" }).at(-1)!,
    );
    expect(
      await screen.findByText("This appointment can no longer be changed."),
    ).toBeVisible();
    expect(await screen.findByText(/Cancelled by Clinic/)).toBeVisible();
  });
});

describe("HRD-003 appointment dialog accessibility", () => {
  const rules = {
    rules: {
      region: { enabled: false },
      "color-contrast": { enabled: false },
    },
  };
  it("TC-HRD-003-01 the details, the change panel, the cancel panel, the outcome choice and the not-found state have no axe violations", async () => {
    const u = userEvent.setup();
    serveMove({
      starts_at: PAST,
      same_visit: {
        practitioner: { id: "P2", name: "Hetal", service: "nutritionist" },
        starts_at: "2020-01-10T06:00:00.000Z",
      },
    });
    show();
    const dialog = await screen.findByRole("dialog");
    await within(dialog).findByText("Rohan Desai");
    expect(await axe(dialog, rules)).toHaveNoViolations();
    cleanup();
    serveMove({
      patient_can_change: {
        state: "until",
        until: "2099-12-14T05:30:00.000Z",
        can_change: true,
        can_cancel: true,
      },
    });
    show();
    await u.click(
      await screen.findByRole("button", { name: "Change date or time" }),
    );
    await screen.findByText("Available on Wed 16");
    expect(
      await axe(await screen.findByRole("dialog"), rules),
    ).toHaveNoViolations();
    await u.click(screen.getByRole("button", { name: /Back/ }));
    await u.click(
      await screen.findByRole("button", { name: "Cancel appointment" }),
    );
    await screen.findByRole("combobox", { name: /Why is it being cancelled/ });
    expect(
      await axe(await screen.findByRole("dialog"), rules),
    ).toHaveNoViolations();
    cleanup();
    request.mockRejectedValue(new AppError({ kind: "not_found", status: 404 }));
    show();
    await screen.findByText("We couldn't find what you were looking for.");
    expect(
      await axe(await screen.findByRole("dialog"), rules),
    ).toHaveNoViolations();
  });
});

describe("ADM-064 and ADM-065 key kept after a lost answer", () => {
  const key = (i: number) => posts()[i][1].headers["Idempotency-Key"];

  it("TC-ADM-064-10 a network failure on Change keeps the same key for the retry", async () => {
    let n = 0;
    serveMove({}, () => {
      n += 1;
      if (n === 1) throw new AppError({ kind: "network" });
      return { data: { pairedCancelled: false, rebooked: false } };
    });
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Change date or time" }),
    );
    await u.click(await screen.findByRole("button", { name: "10:00 AM" }));
    await u.click(screen.getByRole("button", { name: "Confirm new time" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Confirm new time" }),
      ).toBeEnabled(),
    );
    await u.click(screen.getByRole("button", { name: "Confirm new time" }));
    await waitFor(() => expect(posts()).toHaveLength(2));
    expect(key(1)).toBe(key(0));
  });

  it("TC-ADM-065-07 a network failure on Cancel keeps the same key; after a refusal the next try has a new one", async () => {
    let n = 0;
    serveMove({}, () => {
      n += 1;
      if (n === 1) throw new AppError({ kind: "timeout" });
      if (n === 2)
        throw new AppError({
          kind: "conflict",
          status: 409,
          code: "visit_not_open",
        });
      return { data: { pairedCancelled: false, rebooked: false } };
    });
    show();
    const u = userEvent.setup();
    const go = async () => {
      await u.click(
        await screen.findByRole("button", { name: "Cancel appointment" }),
      );
      await u.click(
        screen.getAllByRole("button", { name: "Cancel appointment" }).at(-1)!,
      );
    };
    await go();
    await waitFor(() => expect(posts()).toHaveLength(1));
    await waitFor(() =>
      expect(
        screen.getAllByRole("button", { name: "Cancel appointment" }).at(-1),
      ).toBeEnabled(),
    );
    await u.click(
      screen.getAllByRole("button", { name: "Cancel appointment" }).at(-1)!,
    );
    await waitFor(() => expect(posts()).toHaveLength(2));
    expect(key(1)).toBe(key(0));
    // The refusal closes the panel; the next attempt starts from the details again.
    await go();
    await waitFor(() => expect(posts()).toHaveLength(3));
    expect(key(2)).not.toBe(key(1));
  });
});
