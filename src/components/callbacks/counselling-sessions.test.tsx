import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import CounsellingSessions from "@/components/callbacks/counselling-sessions";
import type { Callback } from "@/lib/callbacks";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  navigation.reset("/counselling-sessions");
  cleanup();
  vi.clearAllMocks();
});

const cb = (
  id: string,
  status: string,
  over: Partial<Callback> = {},
): Callback => ({
  id,
  name: `Person ${id}`,
  mobile: "+919876543210",
  clinic: "T1",
  helpWith: "Weight loss",
  bestTime: "Evening",
  note: null,
  source: "WhatsApp",
  status,
  calls: 0,
  receivedAt: "2099-12-15T05:30:00.000Z",
  ...over,
});
const list = (items: Callback[], extra: object = {}) => ({
  data: { items, newCount: 2, page: 1, pageSize: 20, ...extra },
});
const serve = (
  items: Callback[],
  post?: (path: string, body: Record<string, unknown>) => unknown,
  history: object[] = [],
) =>
  request.mockImplementation(
    async (
      path: string,
      init?: { method?: string; body?: Record<string, unknown> },
    ) => {
      if (path === "/api/patients/clinics")
        return { data: { clinics: [{ id: "T1", name: "Fixobese Surat" }] } };
      if (init?.method === "POST")
        return post
          ? post(path, init.body ?? {})
          : { data: { ...cb("X", "Called"), callLog: [] } };
      if (/^\/api\/callbacks\/[^/]+$/.test(path))
        return { data: { ...cb("X", "New"), callLog: history } };
      return list(items);
    },
  );
const show = () => renderWithProviders(<CounsellingSessions />);
const posts = () => request.mock.calls.filter((c) => c[1]?.method === "POST");

describe("ADM-066 counselling sessions list", () => {
  it("TC-ADM-066-01 lists the requests with the new count, the clinic name and the columns", async () => {
    serve([cb("1", "New", { note: "Asked about fees", calls: 2 })]);
    show();
    expect(await screen.findByText("Person 1")).toBeVisible();
    expect(screen.getByText(/Call-back requests · 2 new/)).toBeVisible();
    expect(screen.getByText("+919876543210")).toBeVisible();
    expect(screen.getByText("Asked about fees")).toBeVisible();
    expect(screen.getByText("2 calls")).toBeVisible();
    expect(screen.getByText("Fixobese Surat")).toBeVisible();
    expect(screen.getByText("Evening")).toBeVisible();
  });

  it("TC-ADM-066-03 Log call is offered only for open requests", async () => {
    serve([
      cb("1", "New"),
      cb("2", "Call later"),
      cb("3", "Session booked"),
      cb("4", "Closed"),
    ]);
    show();
    await screen.findByText("Person 1");
    expect(screen.getAllByRole("button", { name: /^Log call/ })).toHaveLength(
      2,
    );
  });

  it("TC-ADM-066-04 the status filter asks the ERP for that status", async () => {
    serve([cb("1", "Called")]);
    show();
    await screen.findByText("Person 1");
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Status" }),
      "Called",
    );
    await waitFor(() =>
      expect(
        request.mock.calls.some(
          (c) => c[0] === "/api/callbacks" && c[1]?.params?.status === "Called",
        ),
      ).toBe(true),
    );
  });

  it("TC-ADM-066-06 an empty list says so; a failed load offers Try again", async () => {
    serve([]);
    show();
    expect(await screen.findByText("No call-back requests")).toBeVisible();
    cleanup();
    request.mockImplementation(async (path: string) => {
      if (path === "/api/patients/clinics") return { data: { clinics: [] } };
      throw new AppError({ kind: "server", status: 500 });
    });
    show();
    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeVisible();
  });
});

describe("ADM-067 add request", () => {
  const open = async () => {
    serve([cb("1", "New")]);
    show();
    const u = userEvent.setup();
    await u.click(await screen.findByRole("button", { name: "Add request" }));
    return { u, dialog: await screen.findByRole("dialog") };
  };

  it("TC-ADM-067-02 a mobile that is not 10 digits starting 6-9 shows the error and keeps Save disabled", async () => {
    const { u, dialog } = await open();
    await u.type(within(dialog).getByLabelText(/^Mobile number/), "5123456789");
    expect(
      within(dialog).getByText(
        "Enter a 10-digit mobile number starting with 6, 7, 8 or 9.",
      ),
    ).toBeVisible();
    expect(within(dialog).getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("TC-ADM-067-03 a name with other characters shows the error", async () => {
    const { u, dialog } = await open();
    await u.type(within(dialog).getByLabelText(/^Name/), "12@");
    expect(
      within(dialog).getByText("Enter a name of up to 50 letters."),
    ).toBeVisible();
  });

  it("TC-ADM-067-04 a note over 300 characters shows the error and disables Save", async () => {
    const { u, dialog } = await open();
    await u.type(within(dialog).getByLabelText(/^Name/), "Asha Mehta");
    await u.type(within(dialog).getByLabelText(/^Mobile number/), "9876543210");
    await u.click(within(dialog).getByLabelText("Anything else? (Optional)"));
    await u.paste("x".repeat(301));
    expect(
      within(dialog).getByText("The note can have at most 300 characters."),
    ).toBeVisible();
    expect(within(dialog).getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("TC-ADM-067-01 Save sends the request with a key and reloads the list", async () => {
    const { u, dialog } = await open();
    await u.type(within(dialog).getByLabelText(/^Name/), "Asha Mehta");
    await u.type(within(dialog).getByLabelText(/^Mobile number/), "9876543210");
    await u.selectOptions(
      within(dialog).getByLabelText("Source"),
      "Phone call",
    );
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][0]).toBe("/api/callbacks");
    expect(posts()[0][1].body).toMatchObject({
      clinic: "T1",
      name: "Asha Mehta",
      mobile: "9876543210",
      source: "Phone call",
      helpWith: null,
      bestTime: null,
      note: null,
    });
    expect(posts()[0][1].headers["Idempotency-Key"]).toBeTruthy();
    await waitFor(() =>
      expect(
        request.mock.calls.filter(
          (c) => c[0] === "/api/callbacks" && !c[1]?.method,
        ).length,
      ).toBeGreaterThan(1),
    );
  });

  it("TC-ADM-067-05 a field the ERP rejects shows our text under it", async () => {
    serve([cb("1", "New")], () => {
      throw new AppError({
        kind: "validation",
        status: 422,
        code: "validation_error",
        details: { fields: ["mobile"] },
      });
    });
    show();
    const u = userEvent.setup();
    await u.click(await screen.findByRole("button", { name: "Add request" }));
    const dialog = await screen.findByRole("dialog");
    await u.type(within(dialog).getByLabelText(/^Name/), "Asha Mehta");
    await u.type(within(dialog).getByLabelText(/^Mobile number/), "9876543210");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText(
        "Enter a 10-digit mobile number starting with 6, 7, 8 or 9.",
      ),
    ).toBeVisible();
  });
});

describe("ADM-068 log call", () => {
  const open = async (history: object[] = []) => {
    serve([cb("1", "New")], undefined, history);
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Log call Person 1" }),
    );
    return { u, dialog: await screen.findByRole("dialog") };
  };

  it("TC-ADM-068-01 Save is disabled until an outcome is chosen; the four outcomes are listed exactly", async () => {
    const { dialog } = await open();
    expect(within(dialog).getByRole("button", { name: "Save" })).toBeDisabled();
    expect(
      within(dialog)
        .getAllByRole("radio")
        .map((r) => r.closest("label")?.textContent),
    ).toEqual([
      "Reached — booking the session",
      "No answer — try again",
      "Asked to call later",
      "Not interested",
    ]);
  });

  it("TC-ADM-068-02 a note over 300 characters shows the error and disables Save", async () => {
    const { u, dialog } = await open();
    await u.click(within(dialog).getByLabelText("No answer — try again"));
    await u.click(within(dialog).getByLabelText("Note"));
    await u.paste("x".repeat(301));
    expect(
      within(dialog).getByText("The note can have at most 300 characters."),
    ).toBeVisible();
    expect(within(dialog).getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("TC-ADM-068-03 Save sends the exact outcome text and note with a key, then reloads", async () => {
    const { u, dialog } = await open();
    await u.click(
      within(dialog).getByLabelText("Reached — booking the session"),
    );
    await u.type(within(dialog).getByLabelText("Note"), "Wants Saturday");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][0]).toBe("/api/callbacks/1/log-call");
    expect(posts()[0][1].body).toEqual({
      outcome: "Reached — booking the session",
      note: "Wants Saturday",
    });
    expect(posts()[0][1].headers["Idempotency-Key"]).toBeTruthy();
  });

  it("TC-ADM-068-04 earlier calls are listed", async () => {
    const { dialog } = await open([
      {
        calledAt: "2099-12-14T05:30:00.000Z",
        outcome: "Asked to call later",
        note: "After 6 pm",
      },
      {
        calledAt: "2099-12-14T09:30:00.000Z",
        outcome: "No answer — try again",
        note: null,
      },
    ]);
    expect(
      await within(dialog).findByText(/Asked to call later — After 6 pm/),
    ).toBeVisible();
    expect(within(dialog).getAllByRole("listitem")).toHaveLength(2);
  });

  it("TC-ADM-068-06 a request closed elsewhere shows the mapped message with its status and reloads the list", async () => {
    serve([cb("1", "New")], () => {
      throw new AppError({
        kind: "conflict",
        status: 409,
        code: "callback_not_open",
        details: { status: "Closed" },
      });
    });
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Log call Person 1" }),
    );
    const dialog = await screen.findByRole("dialog");
    await u.click(within(dialog).getByLabelText("Not interested"));
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText("This request is already Closed."),
    ).toBeVisible();
    await waitFor(() =>
      expect(
        request.mock.calls.filter(
          (c) => c[0] === "/api/callbacks" && !c[1]?.method,
        ).length,
      ).toBeGreaterThan(1),
    );
  });

  it("TC-ADM-068-07 a note the ERP rejects shows the error under the note", async () => {
    serve([cb("1", "New")], () => {
      throw new AppError({
        kind: "validation",
        status: 422,
        code: "validation_error",
        details: { fields: ["note"] },
      });
    });
    show();
    const u = userEvent.setup();
    await u.click(
      await screen.findByRole("button", { name: "Log call Person 1" }),
    );
    const dialog = await screen.findByRole("dialog");
    await u.click(within(dialog).getByLabelText("Not interested"));
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText(
        "The note can have at most 300 characters.",
      ),
    ).toBeVisible();
  });
});
