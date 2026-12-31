import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import SendAppLink from "@/components/patient/send-app-link";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

type Over = Partial<React.ComponentProps<typeof SendAppLink>["state"]>;
const show = (over: Over = {}, onSent = vi.fn(), onStale = vi.fn()) => {
  renderWithProviders(
    <SendAppLink
      onSent={onSent}
      onStale={onStale}
      patientId="FXO-0042"
      state={{
        canSend: true,
        mobile: "9876543210",
        status: "no_app_account",
        whatsapp: true,
        ...over,
      }}
    />,
  );
  return { onSent, onStale };
};
const sentState = {
  status: "invited",
  whatsapp: true,
  canSend: true,
  mobile: "9876543210",
  sentAt: "2026-12-15T10:00:00.000Z",
};
const refuse = (code: string, details?: object) =>
  Object.assign(new Error(code), { code, details });

describe("ADM-016 send or resend the app link", () => {
  it("TC-ADM-016-01 Send when never sent, Resend when invited, nothing when signed up or the server says no", () => {
    show();
    expect(screen.getByRole("button", { name: "Send App Link" })).toBeVisible();
    cleanup();
    show({ status: "invited" });
    expect(
      screen.getByRole("button", { name: "Resend App Link" }),
    ).toBeVisible();
    cleanup();
    show({ status: "signed_up" });
    expect(screen.queryByRole("button")).toBeNull();
    cleanup();
    show({ canSend: false });
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("TC-ADM-016-02 never asked: a dialog needs the tick, then sends patientAgreed true", async () => {
    request.mockResolvedValue({ data: sentState });
    const u = userEvent.setup();
    const { onSent } = show({ whatsapp: null });
    await u.click(screen.getByRole("button", { name: "Send App Link" }));
    const dialog = await screen.findByRole("dialog");
    const send = within(dialog).getByRole("button", { name: "Send" });
    expect(send).toBeDisabled();
    await u.click(
      within(dialog).getByLabelText(
        "The patient agreed to receive WhatsApp messages",
      ),
    );
    await u.click(send);
    await waitFor(() => expect(onSent).toHaveBeenCalledWith(sentState));
    const [path, init] = request.mock.calls[0];
    expect(path).toBe("/api/patients/FXO-0042/app-link");
    expect(init.body).toEqual({ patientAgreed: true });
    expect(init.headers["Idempotency-Key"]).toBeTruthy();
  });

  it("TC-ADM-016-03 a patient who said no gets a disabled button and the reason", () => {
    show({ whatsapp: false });
    expect(
      screen.getByRole("button", { name: "Send App Link" }),
    ).toBeDisabled();
    expect(
      screen.getByText(
        "The patient has said no to WhatsApp messages in the app.",
      ),
    ).toBeVisible();
  });

  it("TC-ADM-016-04 consent already given: one click sends, and nothing shows as sent before the answer", async () => {
    let release: (v: unknown) => void = () => {};
    request.mockReturnValue(new Promise((r) => (release = r)));
    const u = userEvent.setup();
    const { onSent } = show();
    await u.click(screen.getByRole("button", { name: "Send App Link" }));
    expect(onSent).not.toHaveBeenCalled();
    expect(screen.queryByText("App link sent to 9876543210")).toBeNull();
    release({ data: sentState });
    expect(
      await screen.findByText("App link sent to 9876543210"),
    ).toBeVisible();
    expect(onSent).toHaveBeenCalled();
  });

  it("TC-ADM-016-05 the 3-in-24-hours limit says when to retry", async () => {
    request.mockRejectedValue(refuse("rate_limited", { retryIn: 3600 }));
    const u = userEvent.setup();
    show();
    await u.click(screen.getByRole("button", { name: "Send App Link" }));
    expect(
      await screen.findByText(
        "The limit of 3 links in 24 hours is reached. Try again in 60 minutes.",
      ),
    ).toBeVisible();
  });

  it("TC-ADM-016-06 already on the app, or link not set up: a clear message and the card is told to refresh", async () => {
    const u = userEvent.setup();
    request.mockRejectedValueOnce(refuse("conflict"));
    const { onStale } = show();
    await u.click(screen.getByRole("button", { name: "Send App Link" }));
    expect(
      await screen.findByText("This patient already uses the app."),
    ).toBeVisible();
    expect(onStale).toHaveBeenCalledTimes(1);
    request.mockRejectedValueOnce(
      refuse("validation_error", { fields: { patient: "not_configured" } }),
    );
    await u.click(screen.getByRole("button", { name: "Send App Link" }));
    expect(
      await screen.findByText(
        "The app link isn't set up yet. Ask your Business Admin.",
      ),
    ).toBeVisible();
    expect(onStale).toHaveBeenCalledTimes(2);
  });

  it("TC-ADM-016-08 a network failure keeps the key for the retry; a refusal takes a new one", async () => {
    const u = userEvent.setup();
    request.mockRejectedValueOnce(new Error("network"));
    request.mockResolvedValueOnce({ data: sentState });
    show();
    await u.click(screen.getByRole("button", { name: "Send App Link" }));
    expect(
      await screen.findByText("We could not send the link. Try again."),
    ).toBeVisible();
    await u.click(screen.getByRole("button", { name: "Send App Link" }));
    await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
    const key = (i: number) =>
      request.mock.calls[i][1].headers["Idempotency-Key"];
    expect(key(0)).toBe(key(1));
  });
});
