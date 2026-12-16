import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import OnlineVisitLinks from "@/components/appointments/online-visit-links";
import { isMeetingLink, type ApptRow } from "@/lib/appointments";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  navigation.reset("/online-visit-links");
  cleanup();
  vi.clearAllMocks();
});

const row = (
  id: string,
  name: string,
  over: Partial<ApptRow> = {},
): ApptRow => ({
  id,
  patient: { id: `FXO-${id}`, name },
  service: "endocrinologist",
  practitionerName: "Dr Rao",
  startsAt: "2099-12-15T05:30:00.000Z",
  minutes: 30,
  online: true,
  clinic: "S",
  provider: null,
  bookedBy: "Clinic",
  status: "Booked",
  canChange: null,
  sameVisit: null,
  uses: null,
  trial: null,
  ...over,
});
const serve = (post?: () => unknown) =>
  request.mockImplementation(
    async (path: string, init?: { method?: string }) => {
      if (init?.method === "POST")
        return post ? post() : { data: { changed: true } };
      return {
        data: {
          needed: [row("A", "Asha Rao")],
          added: [row("B", "Bela Shah", { provider: "zoom" })],
          truncated: false,
        },
      };
    },
  );
const show = (canEdit = true) =>
  renderWithProviders(<OnlineVisitLinks canEdit={canEdit} />);
const posts = () => request.mock.calls.filter((c) => c[1]?.method === "POST");

describe("ADM-072 online visit links", () => {
  it("TC-ADM-072-01 Needed lists visits without a link and Added those with one, with the provider and never the URL", async () => {
    serve();
    show();
    expect(await screen.findByText("Asha Rao")).toBeVisible();
    expect(screen.getByRole("tab", { name: "Needed (1)" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await userEvent.click(screen.getByRole("tab", { name: "Added (1)" }));
    expect(screen.getByText("Bela Shah")).toBeVisible();
    expect(screen.getByText("Zoom · link sent")).toBeVisible();
    expect(screen.queryByText("Asha Rao")).toBeNull();
  });

  it("TC-ADM-072-02 the link checks accept Meet and Zoom join links and reject everything else", () => {
    expect(isMeetingLink("https://meet.google.com/abc-defg-hij")).toBe(true);
    expect(isMeetingLink("https://zoom.us/j/12345678901?pwd=x")).toBe(true);
    for (const bad of [
      "http://meet.google.com/abc-defg-hij",
      "https://example.com/j/1",
      "https://zoom.us/s/123",
      "https://zoom.us/my/room",
      "https://meet.google.com/a b",
      "https://zoom.us/j/1" + "1".repeat(500),
      "nonsense",
      "",
    ])
      expect(isMeetingLink(bad)).toBe(false);
  });

  it("TC-ADM-072-03 an invalid link shows the inline error and Save stays disabled", async () => {
    serve();
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Add meeting link Asha Rao" }),
    );
    const dialog = await screen.findByRole("dialog");
    await u.type(
      within(dialog).getByPlaceholderText("Paste the Google Meet or Zoom link"),
      "https://example.com/x",
    );
    await u.tab();
    expect(
      within(dialog).getByText(
        "Enter a valid Google Meet or Zoom link (https).",
      ),
    ).toBeVisible();
    expect(
      within(dialog).getByRole("button", { name: "Save link" }),
    ).toBeDisabled();
  });

  it("TC-ADM-072-04 Save sends the link with a key, then reloads the list", async () => {
    serve();
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Add meeting link Asha Rao" }),
    );
    await u.type(
      screen.getByPlaceholderText("Paste the Google Meet or Zoom link"),
      "https://meet.google.com/abc-defg-hij",
    );
    await u.click(screen.getByRole("button", { name: "Save link" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][0]).toBe("/api/appointments/A/meeting-link");
    expect(posts()[0][1].body).toEqual({
      link: "https://meet.google.com/abc-defg-hij",
    });
    expect(posts()[0][1].headers["Idempotency-Key"]).toBeTruthy();
    await waitFor(() =>
      expect(
        request.mock.calls.filter(
          (c) => c[0] === "/api/appointments/online-links",
        ).length,
      ).toBeGreaterThan(1),
    );
  });

  it("TC-ADM-072-05 an unchanged link says 'No changes to save' and the dialog stays", async () => {
    serve(() => ({ data: { changed: false } }));
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Add meeting link Asha Rao" }),
    );
    await u.type(
      screen.getByPlaceholderText("Paste the Google Meet or Zoom link"),
      "https://meet.google.com/abc-defg-hij",
    );
    await u.click(screen.getByRole("button", { name: "Save link" }));
    expect(await screen.findByText("No changes to save")).toBeVisible();
  });

  it("TC-ADM-072-06 Remove link asks first, then sends null", async () => {
    serve();
    show();
    const u = userEvent.setup();
    await u.click(await screen.findByRole("tab", { name: /Added/ }));
    await u.click(
      screen.getByRole("button", { name: "Remove link Bela Shah" }),
    );
    expect(posts()).toHaveLength(0);
    await u.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Remove link",
      }),
    );
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toEqual({ link: null });
  });

  it("TC-ADM-072-07 the ERP rejecting the link shows the generic text, never the ERP's; a closed visit shows its own message", async () => {
    serve(() => {
      throw new AppError({
        kind: "validation",
        status: 422,
        code: "validation_error",
      });
    });
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Add meeting link Asha Rao" }),
    );
    await u.type(
      screen.getByPlaceholderText("Paste the Google Meet or Zoom link"),
      "https://meet.google.com/abc-defg-hij",
    );
    await u.click(screen.getByRole("button", { name: "Save link" }));
    expect(
      await screen.findByText(
        "Enter a valid Google Meet or Zoom link (https).",
      ),
    ).toBeVisible();
    cleanup();
    serve(() => {
      throw new AppError({
        kind: "conflict",
        status: 409,
        code: "visit_not_open",
      });
    });
    show();
    await u.click(
      await screen.findByRole("button", { name: "Add meeting link Asha Rao" }),
    );
    await u.type(
      screen.getByPlaceholderText("Paste the Google Meet or Zoom link"),
      "https://meet.google.com/abc-defg-hij",
    );
    await u.click(screen.getByRole("button", { name: "Save link" }));
    expect(
      await screen.findByText("This appointment can no longer be changed."),
    ).toBeVisible();
  });

  it("TC-ADM-072-08 without appointment.book there are no action buttons", async () => {
    serve();
    show(false);
    await screen.findByText("Asha Rao");
    expect(
      screen.queryByRole("button", { name: /Add meeting link/ }),
    ).toBeNull();
  });

  it("TC-ADM-072-09 an empty Needed tab says every online visit has a link", async () => {
    request.mockResolvedValue({
      data: { needed: [], added: [], truncated: false },
    });
    show();
    expect(
      await screen.findByText("Every online visit has a link"),
    ).toBeVisible();
  });
});
