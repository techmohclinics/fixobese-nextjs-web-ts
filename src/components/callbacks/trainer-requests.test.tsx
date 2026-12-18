import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import type { SessionRequest } from "@/lib/session-requests";
import TrainerRequests from "@/components/callbacks/trainer-requests";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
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
  navigation.reset("/gym-trainer-requests");
  cleanup();
  vi.clearAllMocks();
});

const row = (
  id: string,
  over: Partial<SessionRequest> = {},
): SessionRequest => ({
  id,
  patientId: `FXPAT-${id}`,
  patientName: `Patient ${id}`,
  clinic: "T1",
  clinicName: null,
  trainer: "Rohan Desai",
  planStatus: "No plan",
  status: "New",
  requestedAt: "2099-12-15T05:30:00.000Z",
  closeNote: null,
  ...over,
});
type Init = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  params?: Record<string, unknown>;
};
const serve = (
  rows: SessionRequest[],
  write?: (path: string, init: Init) => unknown,
) =>
  request.mockImplementation(async (path: string, init: Init = {}) => {
    if (init.method === "POST")
      return write ? write(path, init) : { data: rows[0] };
    return {
      data: {
        rows,
        total: rows.length,
        newCount: rows.filter((r) => r.status === "New").length,
      },
    };
  });
const posts = () => request.mock.calls.filter((c) => c[1]?.method === "POST");

describe("ADM-088 personal trainer session requests", () => {
  it("TC-ADM-088-01 (axe, no violations) lists the columns with our wording, and the title carries the New count", async () => {
    serve([
      row("A"),
      row("B", {
        status: "Contacted",
        planStatus: "Ending soon",
        trainer: null,
      }),
    ]);
    renderWithProviders(<TrainerRequests />);
    expect(await screen.findByText("Patient A")).toBeVisible();
    expect(
      screen.getByRole("heading", {
        name: "Personal trainer session requests (1)",
      }),
    ).toBeVisible();
    for (const h of [
      "Patient",
      "Clinic",
      "Personal trainer",
      "Plan status",
      "Requested on",
      "Status",
    ])
      expect(screen.getByRole("columnheader", { name: h })).toBeVisible();
    expect(screen.getByText("Ending soon")).toBeVisible();
    expect(
      within(screen.getByRole("table")).getByText("Contacted"),
    ).toBeVisible();
    expect(
      (
        await axe(document.body, {
          rules: {
            "color-contrast": { enabled: false },
            region: { enabled: false },
          },
        })
      ).violations.map((v) => v.id),
    ).toEqual([]);
  });

  it("TC-ADM-088-02 the filter is the ERP's: Open by default, then the chosen status", async () => {
    serve([row("A")]);
    const u = userEvent.setup();
    renderWithProviders(<TrainerRequests />);
    await screen.findByText("Patient A");
    expect(request.mock.calls[0][1].params.status).toBe("pending");
    await u.selectOptions(screen.getByRole("combobox"), "Closed");
    await waitFor(() =>
      expect(request.mock.calls.at(-1)![1].params.status).toBe("Closed"),
    );
  });

  it("TC-ADM-088-03 no requests shows the empty text", async () => {
    serve([]);
    renderWithProviders(<TrainerRequests />);
    expect(
      await screen.findByText("No pending personal trainer requests."),
    ).toBeVisible();
  });

  it("TC-ADM-088-05 the patient name opens that patient's Activity tab", async () => {
    serve([row("A")]);
    renderWithProviders(<TrainerRequests />);
    expect(
      await screen.findByRole("link", { name: "Patient A" }),
    ).toHaveAttribute("href", "/patients/FXPAT-A?tab=activity");
  });

  it("TC-ADM-088-12 the Clinic column shows the clinic name when the ERP sends it, else the id", async () => {
    serve([row("A", { clinicName: "Fixobese Surat" }), row("B")]);
    renderWithProviders(<TrainerRequests />);
    await screen.findByText("Patient A");
    expect(screen.getByText("Patient A").closest("tr")).toHaveTextContent(
      "Fixobese Surat",
    );
    expect(screen.getByText("Patient B").closest("tr")).toHaveTextContent("T1");
  });

  it("TC-ADM-088-07 a failed load shows the error with Try again", async () => {
    request.mockRejectedValue(
      new AppError({ kind: "server", status: 502, code: "server" }),
    );
    renderWithProviders(<TrainerRequests />);
    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeVisible();
  });
});

describe("ADM-089 request actions", () => {
  it("TC-ADM-089-01 actions only for New and Contacted; Mark contacted only while New", async () => {
    serve([
      row("A"),
      row("B", { status: "Contacted" }),
      row("C", { status: "Session booked" }),
      row("D", { status: "Closed" }),
    ]);
    renderWithProviders(<TrainerRequests />);
    await screen.findByText("Patient A");
    expect(
      screen.getByRole("button", { name: "Mark contacted Patient A" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Mark contacted Patient B" }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "Close Patient B" }),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: /Patient C/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Patient D/ })).toBeNull();
  });

  it("TC-ADM-089-02 Mark contacted shows Contacted only after the ERP's answer, and sends an Idempotency-Key", async () => {
    serve([row("A")], () => ({ data: row("A", { status: "Contacted" }) }));
    const u = userEvent.setup();
    renderWithProviders(<TrainerRequests />);
    await u.click(
      await screen.findByRole("button", { name: "Mark contacted Patient A" }),
    );
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][0]).toBe("/api/session-requests/A/contacted");
    expect(posts()[0][1].headers["Idempotency-Key"]).toMatch(/\S+/);
    expect(
      await within(screen.getByRole("table")).findByText("Contacted"),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Mark contacted Patient A" }),
    ).toBeNull();
  });

  it("TC-ADM-089-03 Close needs a note of 1 to 300 characters and sends it once", async () => {
    serve([row("A")], () => ({
      data: row("A", { status: "Closed", closeNote: "x" }),
    }));
    const u = userEvent.setup();
    renderWithProviders(<TrainerRequests />);
    await u.click(
      await screen.findByRole("button", { name: "Close Patient A" }),
    );
    const dialog = await screen.findByRole("dialog");
    await u.click(
      within(dialog).getByRole("button", { name: "Close request" }),
    );
    expect(
      within(dialog).getByText("Add a short note (up to 300 characters)."),
    ).toBeVisible();
    await u.click(within(dialog).getByLabelText("Note"));
    await u.paste("n".repeat(301));
    await u.click(
      within(dialog).getByRole("button", { name: "Close request" }),
    );
    expect(
      within(dialog).getByText("Add a short note (up to 300 characters)."),
    ).toBeVisible();
    expect(posts()).toHaveLength(0);
    await u.clear(within(dialog).getByLabelText("Note"));
    await u.type(within(dialog).getByLabelText("Note"), "Called, declined");
    await u.click(
      within(dialog).getByRole("button", { name: "Close request" }),
    );
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toEqual({ note: "Called, declined" });
    await waitFor(() => expect(screen.queryByText("Patient A")).toBeNull());
  });

  it("TC-ADM-089-05 a request already closed by someone else shows the message and the list reloads", async () => {
    serve([row("A")], () => {
      throw new AppError({
        kind: "conflict",
        status: 409,
        code: "session_request_not_open",
        details: { status: "Closed" },
      });
    });
    const u = userEvent.setup();
    renderWithProviders(<TrainerRequests />);
    const loads = () =>
      request.mock.calls.filter((c) => c[1]?.method !== "POST").length;
    await u.click(
      await screen.findByRole("button", {
        name: "Mark session booked Patient A",
      }),
    );
    expect(
      await screen.findByText("This request is already Closed."),
    ).toBeVisible();
    await waitFor(() => expect(loads()).toBeGreaterThan(1));
  });

  it("TC-ADM-089-06 a double click sends one request", async () => {
    let release: (v: unknown) => void = () => {};
    serve([row("A")], () => new Promise((r) => (release = r)));
    const u = userEvent.setup();
    renderWithProviders(<TrainerRequests />);
    const button = await screen.findByRole("button", {
      name: "Mark contacted Patient A",
    });
    await u.dblClick(button);
    expect(posts()).toHaveLength(1);
    release({ data: row("A", { status: "Contacted" }) });
  });
});
