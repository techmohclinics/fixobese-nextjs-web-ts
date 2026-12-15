import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import AppAccountCard from "@/components/patient/app-account-card";
import {
  mapAppAccount,
  mapConsentView,
  formatMobile,
} from "@/lib/patient/app-account";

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
  id: "FXO-1",
  status: "no_app_account",
  joined: "clinic",
  mobile: "9876543210",
  whatsapp: null,
  reminders: null,
  signed_up_at: null,
  last_active_at: null,
  app_link_sent_at: null,
  can_send_link: true,
  consent: null,
  ...over,
});
const account = (over: object = {}) => ({ data: mapAppAccount(erp(over)) });
const NOTICE = {
  accepted_at: "2026-12-10T09:30:00.000Z",
  notice: {
    version: "1.2",
    what_we_collect: ["Your name and mobile number", "Health readings"],
    why: "To run your care plan",
    who_sees: ["Your care team"],
  },
};
const serve = (
  acct: object,
  consent: unknown = { data: mapConsentView(NOTICE) },
) =>
  request.mockImplementation(async (path: string) => {
    if (path.endsWith("/app-account")) return acct;
    if (consent instanceof Error) throw consent;
    return consent;
  });
const show = () => renderWithProviders(<AppAccountCard patientId="FXO-1" />);

describe("ADM-015 App account & consent card", () => {
  it("TC-ADM-015-01 the status badge reads Signed up / Invited / No app account", async () => {
    for (const [status, text] of [
      ["signed_up", "Signed up"],
      ["invited", "Invited"],
      ["no_app_account", "No app account"],
    ] as const) {
      serve(account({ status }));
      show();
      expect(await screen.findByText(text)).toBeVisible();
      cleanup();
    }
  });

  it("TC-ADM-015-02 each 'joined' value has its FRD wording", async () => {
    const texts: Record<string, string> = {
      app: "Patient sign-up in the app",
      clinic_then_app: "Invited by clinic → app (Welcome back)",
      clinic_link_sent: "Created by clinic · app link sent",
      clinic: "Created by clinic",
    };
    for (const [joined, text] of Object.entries(texts)) {
      serve(account({ joined }));
      show();
      expect(await screen.findByText(text)).toBeVisible();
      cleanup();
    }
    serve(account({ joined: null }));
    show();
    await screen.findByText("No app account");
    expect(
      screen.getByText("How They Joined").nextElementSibling,
    ).toHaveTextContent("—");
  });

  it("TC-ADM-015-03 signed up shows Signed Up, Reminders and Last Active; invited shows App Link Sent instead", async () => {
    serve(
      account({
        status: "signed_up",
        signed_up_at: "2026-12-01T04:00:00.000Z",
        last_active_at: "2026-12-14T08:15:00.000Z",
        reminders: "Allowed",
      }),
    );
    show();
    expect(await screen.findByText("01 Dec 2026, 09:30")).toBeVisible();
    expect(screen.getByText("Reminders (notifications)")).toBeVisible();
    expect(screen.getByText("Allowed")).toBeVisible();
    expect(screen.getByText("14 Dec 2026, 13:45")).toBeVisible();
    expect(screen.queryByText("App Link Sent")).toBeNull();
    expect(screen.queryByRole("button", { name: /App Link/ })).toBeNull();
    cleanup();
    serve(
      account({
        status: "invited",
        app_link_sent_at: "2026-12-14T08:15:00.000Z",
      }),
    );
    show();
    expect(await screen.findByText("App Link Sent")).toBeVisible();
    expect(screen.queryByText("Signed Up")).toBeNull();
    expect(screen.queryByText("Last Active")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Resend App Link" }),
    ).toBeVisible();
    expect(screen.getByText("+91 98765 43210")).toBeVisible();
  });

  it("TC-ADM-015-04 consent shows the accepted line, or 'Not yet'", async () => {
    serve(
      account({
        consent: {
          accepted_at: "2026-12-10T09:30:00.000Z",
          version: "1.2",
          notice: "x",
        },
      }),
    );
    show();
    expect(
      await screen.findByText(/Accepted 10 Dec 2026, 15:00 · notice v1.2/),
    ).toBeVisible();
    cleanup();
    serve(account());
    show();
    expect(
      await screen.findByText("Not yet — accepted in the app at sign-up"),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "View Consent" })).toBeNull();
  });

  it("TC-ADM-015-05 View Consent opens a read-only dialog with the three headings and the date and version", async () => {
    serve(
      account({
        consent: {
          accepted_at: "2026-12-10T09:30:00.000Z",
          version: "1.2",
          notice: "x",
        },
      }),
    );
    const u = userEvent.setup();
    show();
    await u.click(await screen.findByRole("button", { name: "View Consent" }));
    const dialog = await screen.findByRole("dialog");
    for (const h of ["What we collect", "Why", "Who sees it"])
      expect(within(dialog).getByRole("heading", { name: h })).toBeVisible();
    expect(
      within(dialog).getByText("Your name and mobile number"),
    ).toBeVisible();
    expect(within(dialog).getByText("Your care team")).toBeVisible();
    expect(
      within(dialog).getByText("Accepted 10 Dec 2026, 15:00 · notice v1.2"),
    ).toBeVisible();
    expect(
      within(dialog).queryByRole("button", { name: /accept|withdraw/i }),
    ).toBeNull();
  });

  it("TC-ADM-015-06 a 404 on the consent hides View Consent but keeps the card", async () => {
    serve(
      account({
        consent: {
          accepted_at: "2026-12-10T09:30:00.000Z",
          version: "1.2",
          notice: "x",
        },
      }),
      new AppError({ kind: "not_found", status: 404 }),
    );
    show();
    expect(await screen.findByText(/Accepted 10 Dec 2026/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "View Consent" })).toBeNull();
  });

  it("TC-ADM-015-08 a failed load shows only this card's error with Try again", async () => {
    request.mockRejectedValueOnce(new AppError({ kind: "network" }));
    request.mockResolvedValue(account());
    const u = userEvent.setup();
    show();
    expect(
      await screen.findByText("We could not load the app account."),
    ).toBeVisible();
    await u.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("No app account")).toBeVisible();
  });

  it("TC-ADM-015-09 mobile format and an unknown notice shape still shows its text", () => {
    expect(formatMobile("9876543210")).toBe("+91 98765 43210");
    expect(formatMobile("12345")).toBe("12345");
    const view = mapConsentView({
      accepted_at: "2026-12-10T09:30:00.000Z",
      notice: { version: 2, summary: "Plain summary" },
    });
    expect(view.version).toBe("2");
    expect(view.other).toEqual(["Plain summary"]);
  });
});
