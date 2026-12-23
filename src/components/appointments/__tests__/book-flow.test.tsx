import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import BookAppointmentDialog from "@/components/appointments/book-appointment-dialog";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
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

const tile = (service: string, over: object = {}) => ({
  service,
  left: 2,
  total: 3,
  trial: false,
  enabled: true,
  reason: null,
  opensTrainers: false,
  withDietitian: service === "endocrinologist_nutritionist",
  ...over,
});
const TILES = {
  packageName: "Weight Loss 3 Months",
  ended: false,
  tiles: [
    tile("endocrinologist"),
    tile("nutritionist"),
    tile("gym_trainer", { opensTrainers: true }),
    tile("endocrinologist_nutritionist", { left: 1, total: 1 }),
  ],
  appointmentTypes: [
    { id: "FIRST", name: "First visit", minutes: 30, onlineAllowed: true },
  ],
};
const doctor = (over: object = {}) => ({
  id: "DR-1",
  name: "Dr Meera Shah",
  service: "endocrinologist",
  serviceLabel: "Endocrinologist",
  inPerson: true,
  online: true,
  nextFree: "2026-12-21",
  ...over,
});
// 10:00 and 10:30 IST on Monday 21 December 2026.
const T1 = "2026-12-21T04:30:00.000Z";
const T2 = "2026-12-21T05:00:00.000Z";
const BOOKED = {
  id: "APT-1",
  practitioner: "Dr Meera Shah",
  startsAt: T1,
  online: false,
  clinic: "Fixobese Surat",
  paired: null,
};

type Plan = {
  doctors?: object[] | "fail";
  after?: object | "fail";
  book?: () => unknown;
  types?: object[];
};
const serve = (plan: Plan = {}) =>
  request.mockImplementation(
    async (path: string, opts?: { params?: object }) => {
      if (path.startsWith("/api/patients/clinics"))
        return {
          data: {
            clinics: [{ id: "T1", name: "Fixobese Surat", isLive: true }],
          },
        };
      if (path.startsWith("/api/appointments/package-tiles"))
        return {
          data: {
            ...TILES,
            appointmentTypes: plan.types ?? TILES.appointmentTypes,
          },
        };
      if (path === "/api/scheduling/appointment-types")
        return {
          data: { appointmentTypes: plan.types ?? TILES.appointmentTypes },
        };
      if (path === "/api/scheduling/practitioners") {
        if (plan.doctors === "fail")
          throw new AppError({ kind: "server", status: 503 });
        return { data: { practitioners: plan.doctors ?? [doctor()] } };
      }
      if (path === "/api/scheduling/free-days")
        return {
          data: {
            days: [
              { date: "2026-12-20", free: false },
              { date: "2026-12-21", free: true },
            ],
            nextDay: "2026-12-21",
          },
        };
      if (path === "/api/scheduling/free-slots") {
        void opts;
        return {
          data: {
            day: "2026-12-21",
            slots: [
              { startsAt: T1, free: true, minutes: 30 },
              { startsAt: T2, free: false, minutes: 30 },
            ],
          },
        };
      }
      if (path === "/api/scheduling/nutritionist-after") {
        if (plan.after === "fail")
          throw new AppError({ kind: "server", status: 503 });
        return {
          data: plan.after ?? { name: "Riya Dietitian", startsAt: T2 },
        };
      }
      if (path === "/api/scheduling/book")
        return { data: plan.book?.() ?? BOOKED };
      return { data: { rows: [] } };
    },
  );

const toStep = async (
  step: 3 | 4 | 5,
  service = /^Doctor\s*\d/,
  props = {},
) => {
  const u = userEvent.setup();
  const onBooked = vi.fn();
  const view = renderWithProviders(
    <BookAppointmentDialog
      clinicId="T1"
      onBooked={onBooked}
      onOpenChange={() => {}}
      open
      patient={{ id: "FXO-1", name: "Asha Patel" }}
      {...props}
    />,
  );
  const dialog = await screen.findByRole("dialog");
  const next = () =>
    u.click(within(dialog).getByRole("button", { name: "Continue" }));
  await next();
  await u.click(await within(dialog).findByRole("radio", { name: service }));
  await next();
  if (step >= 4) {
    await u.click(
      await within(dialog).findByRole("button", { name: /Dr Meera Shah/ }),
    );
    await next();
  }
  if (step >= 5) {
    await u.click(
      await within(dialog).findByRole("button", { name: "10:00 AM" }),
    );
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: "Continue" }),
      ).toBeEnabled(),
    );
    await next();
  }
  return { u, dialog, view, onBooked };
};
const bookCall = () =>
  request.mock.calls.find((c) => c[0] === "/api/scheduling/book");

describe("ADM-059 Step 3 choose the doctor", () => {
  it("TC-ADM-059-01 a card shows the name, the role, next free date and modes; the header has the visit counts", async () => {
    serve();
    const { dialog } = await toStep(3);
    expect(
      await within(dialog).findByText("Doctor · 2 of 3 visits left"),
    ).toBeVisible();
    const card = within(dialog).getByRole("button", { name: /Dr Meera Shah/ });
    expect(card).toHaveTextContent("Endocrinologist");
    expect(card).toHaveTextContent("in person & online");
    expect(card).toHaveTextContent("Mon, 21 Dec 2026");
  });

  it("TC-ADM-059-02 a practitioner whose role the ERP does not know is listed without a role line and can be chosen", async () => {
    serve({
      doctors: [doctor({ service: null, serviceLabel: null, nextFree: null })],
    });
    const { u, dialog } = await toStep(3);
    const card = await within(dialog).findByRole("button", {
      name: /Dr Meera Shah/,
    });
    expect(card).not.toHaveTextContent("Endocrinologist");
    await u.click(card);
    expect(
      within(dialog).getByRole("button", { name: "Continue" }),
    ).toBeEnabled();
  });

  it("TC-ADM-059-03 Continue is disabled until exactly one doctor is chosen", async () => {
    serve();
    const { dialog } = await toStep(3);
    await within(dialog).findByRole("button", { name: /Dr Meera Shah/ });
    expect(
      within(dialog).getByRole("button", { name: "Continue" }),
    ).toBeDisabled();
  });

  it("TC-ADM-059-04 the combined service says the dietitian is assigned automatically", async () => {
    serve();
    const { dialog } = await toStep(3, /^Doctor & Dietitian/);
    expect(
      await within(dialog).findByText(
        "The dietitian is assigned automatically — whoever is free right after the doctor.",
      ),
    ).toBeVisible();
  });

  it("TC-ADM-059-05 no practitioner shows the empty state and Continue stays disabled", async () => {
    serve({ doctors: [] });
    const { dialog } = await toStep(3);
    expect(
      await within(dialog).findByText(
        "No practitioners available for this service at this clinic",
      ),
    ).toBeVisible();
    expect(
      within(dialog).getByRole("button", { name: "Continue" }),
    ).toBeDisabled();
  });

  it("TC-ADM-059-06 while the ERP has no practitioner list the step shows an error with Try again", async () => {
    serve({ doctors: "fail" });
    const { dialog } = await toStep(3);
    expect(
      await within(dialog).findByText("The doctors can't be loaded right now."),
    ).toBeVisible();
    expect(
      within(dialog).getByRole("button", { name: "Try again" }),
    ).toBeVisible();
  });
});

describe("ADM-060, ADM-061 and ADM-062 Step 4 date and time", () => {
  it("TC-ADM-060-01 In person is preselected and the days and times come from the ERP", async () => {
    serve();
    const { dialog } = await toStep(4);
    expect(
      await within(dialog).findByRole("radio", { name: "In person" }),
    ).toBeChecked();
    const days = await within(dialog).findByRole("list", {
      name: "Choose a day",
    });
    expect(within(days).getByRole("button", { name: "Sun 20" })).toBeDisabled();
    expect(
      await within(dialog).findByRole("button", { name: "10:00 AM" }),
    ).toBeEnabled();
    expect(
      within(dialog).getByRole("button", { name: "10:30 AM" }),
    ).toBeDisabled();
    const free = request.mock.calls.find(
      (c) => c[0] === "/api/scheduling/free-days",
    );
    expect(free?.[1].params).toMatchObject({
      clinic: "T1",
      practitioner: "DR-1",
      type: "FIRST",
      mode: "in_person",
      patient: "FXO-1",
    });
  });

  it("TC-ADM-060-02 Online is disabled when the practitioner does not offer it", async () => {
    serve({ doctors: [doctor({ online: false })] });
    const { dialog } = await toStep(4);
    expect(
      await within(dialog).findByRole("radio", { name: "Online" }),
    ).toBeDisabled();
  });

  it("TC-ADM-060-03 Continue is disabled until a time is chosen", async () => {
    serve();
    const { u, dialog } = await toStep(4);
    await within(dialog).findByRole("button", { name: "10:00 AM" });
    expect(
      within(dialog).getByRole("button", { name: "Continue" }),
    ).toBeDisabled();
    await u.click(within(dialog).getByRole("button", { name: "10:00 AM" }));
    expect(
      within(dialog).getByRole("button", { name: "Continue" }),
    ).toBeEnabled();
  });

  it("TC-ADM-060-04 no visit types from the ERP shows an error and no times", async () => {
    serve({ types: [] });
    const { dialog } = await toStep(4);
    expect(
      await within(dialog).findByText(
        "The visit types can't be loaded right now.",
      ),
    ).toBeVisible();
    expect(
      within(dialog).getByRole("button", { name: "Continue" }),
    ).toBeDisabled();
  });

  it("TC-ADM-062-01 with the dietitian the preview shows who follows the doctor", async () => {
    serve();
    const { u, dialog } = await toStep(4, /^Doctor & Dietitian/);
    await u.click(
      await within(dialog).findByRole("button", { name: "10:00 AM" }),
    );
    expect(
      await within(dialog).findByText(
        "10:30 AM with Riya Dietitian · assigned automatically",
      ),
    ).toBeVisible();
    const asked = request.mock.calls.find(
      (c) => c[0] === "/api/scheduling/nutritionist-after",
    );
    expect(asked?.[1].params).toMatchObject({
      practitioner: "DR-1",
      nutritionistType: "FIRST",
      startsAt: T1,
    });
  });

  it("TC-ADM-062-02 no dietitian free right after shows the message and keeps Continue disabled", async () => {
    serve({ after: { name: null, startsAt: null } });
    const { u, dialog } = await toStep(4, /^Doctor & Dietitian/);
    await u.click(
      await within(dialog).findByRole("button", { name: "10:00 AM" }),
    );
    expect(
      await within(dialog).findByText(
        "No dietitian free right after — pick another time",
      ),
    ).toBeVisible();
    expect(
      within(dialog).getByRole("button", { name: "Continue" }),
    ).toBeDisabled();
  });

  it("TC-ADM-062-03 a doctor-only booking never asks for a dietitian preview", async () => {
    serve();
    const { u, dialog } = await toStep(4);
    await u.click(
      await within(dialog).findByRole("button", { name: "10:00 AM" }),
    );
    expect(
      request.mock.calls.some(
        (c) => c[0] === "/api/scheduling/nutritionist-after",
      ),
    ).toBe(false);
  });
});

describe("ADM-063 summary, confirm and booked", () => {
  it("TC-ADM-063-01 the summary shows the visit, the date, the clinic and the 24-hour note", async () => {
    serve();
    const { dialog } = await toStep(5);
    expect(await within(dialog).findByText("Check your booking")).toBeVisible();
    expect(within(dialog).getByText("10:00 AM · Dr Meera Shah")).toBeVisible();
    expect(within(dialog).getByText("Fixobese Surat")).toBeVisible();
    expect(within(dialog).getByText(/up to 24 hours before/)).toBeVisible();
  });

  it("TC-ADM-063-02 Confirm books once with an Idempotency-Key and shows the booked screen only after the ERP answered", async () => {
    serve();
    const { u, dialog, onBooked } = await toStep(5);
    await u.click(
      await within(dialog).findByRole("button", { name: "Confirm booking" }),
    );
    expect(
      await within(dialog).findByText("Booked for Mon, 21 Dec 2026"),
    ).toBeVisible();
    expect(
      within(dialog).getByText(
        "The patient sees it in the app under Appointments.",
      ),
    ).toBeVisible();
    const calls = request.mock.calls.filter(
      (c) => c[0] === "/api/scheduling/book",
    );
    expect(calls).toHaveLength(1);
    expect(calls[0][1].headers["Idempotency-Key"]).toBeTruthy();
    expect(calls[0][1].body).toEqual({
      patient: "FXO-1",
      clinic: "T1",
      practitioner: "DR-1",
      appointmentType: "FIRST",
      mode: "in_person",
      startsAt: T1,
    });
    expect(onBooked).toHaveBeenCalledTimes(1);
  });

  it("TC-ADM-063-03 slot taken sends the user back to Step 4 with the message and the choices kept", async () => {
    serve({
      book: () => {
        throw new AppError({
          kind: "conflict",
          status: 409,
          code: "slot_taken",
        });
      },
    });
    const { u, dialog } = await toStep(5);
    await u.click(
      await within(dialog).findByRole("button", { name: "Confirm booking" }),
    );
    expect(
      await within(dialog).findByText(/That slot was just taken/),
    ).toBeVisible();
    expect(within(dialog).queryByText(/Booked for/)).toBeNull();
    expect(
      await within(dialog).findByRole("radio", { name: "In person" }),
    ).toBeChecked();
    expect(
      within(dialog).getByRole("button", { name: "Continue" }),
    ).toBeDisabled();
  });

  it("TC-ADM-063-04 a paired booking says two appointments back to back and lists both", async () => {
    serve({
      book: () => ({
        ...BOOKED,
        paired: {
          id: "APT-2",
          practitioner: "Riya Dietitian",
          startsAt: T2,
          online: false,
        },
      }),
    });
    const { u, dialog } = await toStep(5, /^Doctor & Dietitian/);
    await u.click(
      await within(dialog).findByRole("button", { name: "Confirm booking" }),
    );
    expect(
      await within(dialog).findByText("Two appointments, back to back."),
    ).toBeVisible();
    expect(within(dialog).getByText("10:30 AM · Riya Dietitian")).toBeVisible();
    expect(bookCall()?.[1].body.nutritionistType).toBe("FIRST");
  });

  it("TC-ADM-063-05 an online booking shows the meeting-link note and Add meeting link", async () => {
    serve({ book: () => ({ ...BOOKED, online: true }) });
    const onAddLink = vi.fn();
    const { u, dialog } = await toStep(5, /^Doctor\s*\d/, { onAddLink });
    await u.click(
      await within(dialog).findByRole("button", { name: "Confirm booking" }),
    );
    expect(
      await within(dialog).findByText(/create the Google Meet \/ Zoom call/),
    ).toBeVisible();
    await u.click(
      within(dialog).getByRole("button", { name: "Add meeting link" }),
    );
    expect(onAddLink).toHaveBeenCalledWith("APT-1");
  });

  it("TC-ADM-063-06 View details opens the visit and Done closes the dialog", async () => {
    serve();
    const onViewDetails = vi.fn();
    const onOpenChange = vi.fn();
    const { u, dialog } = await toStep(5, /^Doctor\s*\d/, {
      onViewDetails,
      onOpenChange,
    });
    await u.click(
      await within(dialog).findByRole("button", { name: "Confirm booking" }),
    );
    await u.click(
      await within(dialog).findByRole("button", { name: "View details" }),
    );
    expect(onViewDetails).toHaveBeenCalledWith("APT-1");
    await u.click(within(dialog).getByRole("button", { name: "Done" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("TC-ADM-063-07 a network failure keeps the same Idempotency-Key for the retry", async () => {
    let attempts = 0;
    serve({
      book: () => {
        attempts += 1;
        if (attempts === 1) throw new AppError({ kind: "network" });
        return BOOKED;
      },
    });
    const { u, dialog } = await toStep(5);
    const confirm = () =>
      within(dialog).getByRole("button", { name: "Confirm booking" });
    await u.click(
      await within(dialog).findByRole("button", { name: "Confirm booking" }),
    );
    await waitFor(() => expect(confirm()).toBeEnabled());
    await u.click(confirm());
    await within(dialog).findByText(/Booked for/);
    const keys = request.mock.calls
      .filter((c) => c[0] === "/api/scheduling/book")
      .map((c) => c[1].headers["Idempotency-Key"]);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
  });

  it("TC-ADM-063-08 the booking steps have no accessibility violations", async () => {
    serve();
    const { dialog } = await toStep(5);
    await within(dialog).findByText("Check your booking");
    expect(
      await axe(dialog, {
        rules: {
          region: { enabled: false },
          "color-contrast": { enabled: false },
        },
      }),
    ).toHaveNoViolations();
  });
});
