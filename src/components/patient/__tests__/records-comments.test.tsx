import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import RecordsCard from "@/components/patient/records-card";
import CommentsActivity from "@/components/patient/comments-activity";
import { mapPatientOverview } from "@/lib/patient";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("SHR-007 records", () => {
  const rec = (
    id: string,
    name: string,
    uploadedAt: string,
    source: "app" | "clinic" | "system",
    uploadedBy = "",
  ) => ({ id, name, uploadedAt, source, uploadedBy });

  it("TC-SHR-007-01 lists newest first with who added each", () => {
    renderWithProviders(
      <RecordsCard
        records={[
          rec("c", "DEXA scan", "2026-11-20T05:00:00Z", "clinic"),
          rec("a", "HbA1c report", "2026-12-05T05:00:00Z", "app"),
          rec("b", "RX-2026-0042", "2026-12-01T05:00:00Z", "system", "Dr Rao"),
        ]}
      />,
    );
    expect(screen.getAllByRole("listitem").map((l) => l.textContent)).toEqual([
      "HbA1c report · 05 Dec · Uploaded by patient",
      "RX-2026-0042 · 01 Dec · Dr Rao",
      "DEXA scan · 20 Nov · Uploaded by clinic",
    ]);
  });

  it("TC-SHR-007-02 shows the empty text", () => {
    renderWithProviders(<RecordsCard records={[]} />);
    expect(screen.getByText("No records yet.")).toBeVisible();
  });

  it("TC-SHR-007-03 a long name is cut with the full text in the tooltip", () => {
    const name = "N".repeat(200);
    renderWithProviders(
      <RecordsCard
        records={[rec("x", name, "2026-12-05T05:00:00Z", "clinic")]}
      />,
    );
    expect(screen.getByRole("listitem")).toHaveClass("truncate");
    expect(screen.getByRole("listitem").getAttribute("title")).toContain(name);
  });

  it("TC-SHR-007-03 the overview maps records, a hidden card stays null", () => {
    const header = { id: "F", full_name: "A B", is_active: true };
    const out = mapPatientOverview({
      header,
      records: [
        {
          id: "1",
          name: "x",
          source: "app",
          uploaded_by: "Patient (app)",
          uploaded_at: "2026-12-05T05:00:00Z",
        },
      ],
    });
    expect(out.records?.[0].source).toBe("app");
    expect(mapPatientOverview({ header }).records).toBeNull();
  });
});

describe("SHR-007 comments and activity", () => {
  const feed = {
    comments: [
      {
        id: "c1",
        author: "Dr Rao",
        text: "Review labs.",
        createdAt: "2026-12-10T09:30:00.000Z",
        canDelete: false,
        deletableUntil: null,
      },
    ],
    activity: [
      {
        id: "a1",
        who: "Kavya N",
        text: "Record created",
        createdAt: "2026-11-23T08:00:00.000Z",
      },
      {
        id: "a2",
        who: "Patient",
        text: "Assessment skipped",
        createdAt: "2026-11-25T08:00:00.000Z",
      },
    ],
  };
  const show = (canComment = true) =>
    renderWithProviders(
      <CommentsActivity
        canComment={canComment}
        now={() => new Date("2026-12-08T04:00:00Z")}
        patientId="FXO-1"
      />,
    );

  it("TC-SHR-007-10 renders comments with author and time, and the activity sentences the server wrote, newest first", async () => {
    request.mockResolvedValue({ data: feed });
    show();
    expect(await screen.findByText("Review labs.")).toBeVisible();
    expect(screen.getByText("Dr Rao · 10 Dec")).toBeVisible();
    expect(
      screen.getByText("Kavya N: Record created · 2 weeks ago"),
    ).toBeVisible();
    const lines = screen
      .getAllByRole("listitem")
      .map((li) => li.textContent ?? "")
      .filter((t) => t.includes(":"));
    expect(lines[0]).toContain("Assessment skipped");
  });

  it("TC-SHR-007-05 an empty comment shows the message and sends nothing", async () => {
    request.mockResolvedValue({ data: feed });
    const u = userEvent.setup();
    show();
    await screen.findByText("Review labs.");
    await u.type(screen.getByRole("textbox"), "   ");
    await u.click(screen.getByRole("button", { name: "Comment" }));
    expect(screen.getByText("Type a comment first")).toBeVisible();
    expect(request).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("TC-SHR-007-04 a saved comment goes to the top and the box clears after confirmation", async () => {
    request.mockResolvedValueOnce({ data: feed });
    request.mockResolvedValueOnce({
      data: {
        id: "n",
        author: "Kavya N",
        text: "Visit went well",
        createdAt: "2026-12-08T04:00:00.000Z",
        canDelete: true,
        deletableUntil: "2026-12-08T04:15:00.000Z",
      },
    });
    const u = userEvent.setup();
    show();
    await screen.findByText("Review labs.");
    await u.type(screen.getByRole("textbox"), "Visit went well");
    await u.click(screen.getByRole("button", { name: "Comment" }));
    await waitFor(() => expect(screen.getByRole("textbox")).toHaveValue(""));
    const items = screen.getAllByRole("listitem");
    expect(items[0].textContent).toContain("Visit went well");
    expect(request.mock.calls[1][1].headers["Idempotency-Key"]).toBeTruthy();
  });

  it("TC-SHR-007-07 a failed save keeps the typed text and shows an error", async () => {
    request.mockResolvedValueOnce({ data: feed });
    request.mockRejectedValueOnce(new AppError({ kind: "network" }));
    const u = userEvent.setup();
    show();
    await screen.findByText("Review labs.");
    await u.type(screen.getByRole("textbox"), "Keep me");
    await u.click(screen.getByRole("button", { name: "Comment" }));
    expect(await screen.findByText(/wasn't saved/)).toBeVisible();
    expect(screen.getByRole("textbox")).toHaveValue("Keep me");
  });

  it("TC-SHR-007-08 the trainer has no comment box", async () => {
    request.mockResolvedValue({ data: feed });
    show(false);
    await screen.findByText("Review labs.");
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("TC-SHR-007-11 the section is left out when the ERP has no endpoint", async () => {
    request.mockRejectedValue(
      new AppError({ kind: "not_found", code: "not_available", status: 404 }),
    );
    const view = show();
    await waitFor(() => expect(request).toHaveBeenCalled());
    expect(view.container.textContent).toBe("");
  });

  it("TC-SHR-007-12 the author can delete their own fresh comment; it leaves the list", async () => {
    const mine = {
      ...feed.comments[0],
      id: "mine",
      text: "My note",
      canDelete: true,
      deletableUntil: "2026-12-08T04:15:00.000Z",
    };
    request.mockResolvedValueOnce({
      data: { ...feed, comments: [mine, ...feed.comments] },
    });
    request.mockResolvedValueOnce({ data: { deleted: true } });
    const u = userEvent.setup();
    show();
    await screen.findByText("My note");
    expect(screen.getAllByRole("button", { name: "Delete" })).toHaveLength(1);
    await u.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(screen.queryByText("My note")).toBeNull());
    expect(request.mock.calls[1][0]).toBe(
      "/api/patients/FXO-1/comments/delete",
    );
    expect(request.mock.calls[1][1].body).toEqual({ comment: "mine" });
  });

  it("TC-SHR-007-12 no Delete once the 15 minutes have passed, and a refusal shows an error and keeps the comment", async () => {
    const late = {
      ...feed.comments[0],
      id: "late",
      text: "Late note",
      canDelete: true,
      deletableUntil: "2026-12-08T03:00:00.000Z",
    };
    request.mockResolvedValueOnce({
      data: { ...feed, comments: [late, ...feed.comments] },
    });
    show();
    await screen.findByText("Late note");
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
    cleanup();
    const fresh = {
      ...late,
      id: "fresh",
      text: "Fresh note",
      deletableUntil: "2026-12-08T04:10:00.000Z",
    };
    request.mockResolvedValueOnce({ data: { ...feed, comments: [fresh] } });
    request.mockRejectedValueOnce(
      new AppError({
        kind: "conflict",
        code: "delete_window_over",
        status: 409,
      }),
    );
    const u = userEvent.setup();
    show();
    await screen.findByText("Fresh note");
    await u.click(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByText(/could not be deleted/)).toBeVisible();
    expect(screen.getByText("Fresh note")).toBeVisible();
  });
});

describe("FRD 4.10 comments paging and errors", () => {
  const c = (id: string, text: string) => ({
    id,
    author: "Dr Rao",
    text,
    createdAt: "2026-12-10T09:30:00.000Z",
    canDelete: false,
    deletableUntil: null,
  });
  const page = (over: object) => ({
    data: {
      comments: [],
      activity: [],
      commentsNext: null,
      activityNext: null,
      ...over,
    },
  });

  it("TC-SHR-007-30 Load more adds the next page of comments once, without repeats", async () => {
    request
      .mockResolvedValueOnce(
        page({ comments: [c("1", "First")], commentsNext: "cur-2" }),
      )
      .mockResolvedValueOnce(
        page({ comments: [c("1", "First"), c("2", "Second")] }),
      );
    renderWithProviders(<CommentsActivity patientId="FXO-1" />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Load more" }),
    );
    expect(await screen.findByText("Second")).toBeVisible();
    expect(screen.getAllByText("First")).toHaveLength(1);
    expect(request).toHaveBeenLastCalledWith(
      "/api/patients/FXO-1/comments",
      expect.objectContaining({
        params: { section: "comments", before: "cur-2" },
      }),
    );
    expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
  });

  it("TC-SHR-007-31 a failed load shows an error with Try again, which loads the section", async () => {
    request
      .mockRejectedValueOnce(new AppError({ kind: "network" }))
      .mockResolvedValueOnce(page({ comments: [c("1", "Back again")] }));
    renderWithProviders(<CommentsActivity patientId="FXO-1" />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Comments and activity could not be loaded.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Back again")).toBeVisible();
  });

  it("TC-SHR-007-32 the comment box stops at the 2000-character limit", async () => {
    request.mockResolvedValue(page({}));
    renderWithProviders(<CommentsActivity patientId="FXO-1" />);
    expect(await screen.findByLabelText("Comment")).toHaveAttribute(
      "maxlength",
      "2000",
    );
  });
});
