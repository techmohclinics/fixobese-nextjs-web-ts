import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import { mapPackageTiles } from "@/lib/package-tiles";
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

const t = (service: string, over: object = {}) => ({
  service,
  label: service,
  included: true,
  left: 2,
  total: 3,
  trial: false,
  subtitle: null,
  enabled: true,
  reason: null,
  action: service === "gym_trainer" ? "open_gym_coaches" : "book",
  with_nutritionist: service === "endocrinologist_nutritionist",
  ...over,
});
const erp = (
  tiles: object[],
  pack: object | null = {
    id: "FXPP-1",
    name: "Weight Loss 3 Months",
    state: "running",
    ended: false,
  },
) => ({
  package: pack,
  tiles,
});
const standard = () => [
  t("endocrinologist"),
  t("nutritionist", { left: 1, total: 1, trial: true }),
  t("gym_trainer", { left: 4, total: 6 }),
  t("endocrinologist_nutritionist", { left: 1, total: 1 }),
];
const serve = (answer: object | (() => never)) =>
  request.mockImplementation(async (path: string) => {
    if (path.startsWith("/api/patients/clinics"))
      return {
        data: { clinics: [{ id: "T1", name: "Fixobese Surat", isLive: true }] },
      };
    if (path.startsWith("/api/appointments/package-tiles")) {
      if (typeof answer === "function") return answer();
      return { data: mapPackageTiles(answer) };
    }
    return { data: { rows: [] } };
  });
const open = async (props: object = {}) => {
  const u = userEvent.setup();
  renderWithProviders(
    <BookAppointmentDialog
      clinicId="T1"
      onOpenChange={() => {}}
      open
      patient={{ id: "FXO-1", name: "Asha Patel" }}
      {...props}
    />,
  );
  const dialog = await screen.findByRole("dialog");
  await u.click(
    await within(dialog).findByRole("button", { name: "Continue" }),
  );
  return { u, dialog };
};

describe("ADM-058 Step 2 what would you like to book", () => {
  it("TC-ADM-058-01 each tile shows the server's counts and the header names the package", async () => {
    serve(erp(standard()));
    const { dialog } = await open();
    expect(
      await within(dialog).findByText(
        "Step 2 of 4 · For Asha Patel · Weight Loss 3 Months",
      ),
    ).toBeVisible();
    expect(
      within(dialog).getByRole("radio", {
        name: /Doctor\s*2 of 3 visits left/,
      }),
    ).toBeVisible();
    expect(
      within(dialog).getByRole("radio", {
        name: /Personal trainer\s*4 of 6 sessions left/,
      }),
    ).toBeVisible();
    expect(
      request.mock.calls.some(
        (c) => c[0] === "/api/appointments/package-tiles?patient=FXO-1",
      ),
    ).toBe(true);
  });

  it("TC-ADM-058-02 an unused trial reads 1 trial session", async () => {
    serve(erp(standard()));
    const { dialog } = await open();
    expect(
      await within(dialog).findByRole("radio", {
        name: /Dietitian\s*1 trial session/,
      }),
    ).toBeVisible();
  });

  it("TC-ADM-058-03 a service with nothing left is disabled with the reason", async () => {
    serve(
      erp([
        t("endocrinologist", {
          left: 0,
          enabled: false,
          reason: "No visits left — update the package first",
        }),
        t("nutritionist"),
        t("gym_trainer", {
          included: false,
          left: null,
          total: null,
          enabled: false,
          reason: "Not in this package",
        }),
        t("endocrinologist_nutritionist"),
      ]),
    );
    const { dialog } = await open();
    const doctor = await within(dialog).findByRole("radio", {
      name: /^Doctor(?! &)/,
    });
    expect(doctor).toBeDisabled();
    expect(
      within(dialog).getByText("No visits left — update the package first"),
    ).toBeVisible();
    expect(
      within(dialog).getByRole("radio", { name: /Personal trainer/ }),
    ).toBeDisabled();
    expect(within(dialog).getByText("Not in this package")).toBeVisible();
  });

  it("TC-ADM-058-04 the combined tile shows its helper and Continue moves on once a tile is chosen", async () => {
    serve(erp(standard()));
    const { u, dialog } = await open();
    expect(
      await within(dialog).findByText(
        "Same visit. The first free dietitian slot right after the doctor.",
      ),
    ).toBeVisible();
    const next = within(dialog).getByRole("button", { name: "Continue" });
    expect(next).toBeDisabled();
    await u.click(
      within(dialog).getByRole("radio", { name: /Doctor & Dietitian/ }),
    );
    expect(
      within(dialog).getByRole("radio", { name: /Doctor & Dietitian/ }),
    ).toBeChecked();
    expect(next).toBeEnabled();
    await u.click(next);
    expect(within(dialog).getByText(/Step 3 of 4/)).toBeVisible();
  });

  it("TC-ADM-058-05 choosing Personal trainer shows the note and Open Personal trainers replaces Continue", async () => {
    serve(erp(standard()));
    const { u, dialog } = await open();
    await u.click(
      await within(dialog).findByRole("radio", { name: /Personal trainer/ }),
    );
    expect(within(dialog).getByText(/planned by the trainer/)).toBeVisible();
    expect(
      within(dialog).queryByRole("button", { name: "Continue" }),
    ).toBeNull();
    expect(
      within(dialog).getByRole("link", { name: "Open Personal trainers" }),
    ).toHaveAttribute("href", "/personal-trainers");
  });

  it("TC-ADM-058-06 from the after-counselling card the combined tile is chosen first", async () => {
    serve(erp(standard()));
    const { dialog } = await open({ service: "endocrinologist_nutritionist" });
    expect(
      await within(dialog).findByRole("radio", { name: /Doctor & Dietitian/ }),
    ).toBeChecked();
    expect(
      within(dialog).getByRole("button", { name: "Continue" }),
    ).toBeEnabled();
  });

  it("TC-ADM-058-07 an ended package disables every tile with the reason", async () => {
    serve(
      erp(
        standard().map((x) => ({
          ...x,
          enabled: false,
          reason: "The package has ended — update the package first",
        })),
        {
          id: "FXPP-1",
          name: "Weight Loss 3 Months",
          state: "ended",
          ended: true,
        },
      ),
    );
    const { dialog } = await open();
    await within(dialog).findAllByText(
      "The package has ended — update the package first",
    );
    for (const radio of within(dialog).getAllByRole("radio"))
      expect(radio).toBeDisabled();
  });

  it("TC-ADM-058-08 a patient with no package gets every tile with no counts and the plain header", async () => {
    serve(
      erp(
        standard().map((x) => ({
          ...x,
          included: null,
          left: null,
          total: null,
        })),
        null,
      ),
    );
    const { dialog } = await open();
    expect(
      await within(dialog).findByText("Step 2 of 4 · For Asha Patel"),
    ).toBeVisible();
    expect(within(dialog).getByRole("radio", { name: "Doctor" })).toBeEnabled();
  });

  it("TC-ADM-058-09 a failed call shows the error with Try again and Continue stays disabled", async () => {
    serve(() => {
      throw new AppError({ kind: "network", status: 0, code: "network" });
    });
    const { dialog } = await open();
    expect(
      await within(dialog).findByRole("button", { name: "Try again" }),
    ).toBeVisible();
    expect(
      within(dialog).getByRole("button", { name: "Continue" }),
    ).toBeDisabled();
  });
});
