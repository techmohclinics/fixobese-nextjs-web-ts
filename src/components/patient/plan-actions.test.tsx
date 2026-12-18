import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { AppError } from "@/lib/errors/app-error";
import PlanPanel from "@/components/patient/plan-panel";

const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const summary = (over: object = {}) => ({
  id: "P1",
  name: "Starter",
  status: "Published",
  startDate: "2020-01-01",
  endDate: "2099-12-31",
  weeks: 4,
  trainer: "Rohan Mehta",
  publishedOn: "2019-12-30T06:15:20.412Z",
  endedOn: null,
  ...over,
});
const detail = (over: object = {}) => ({
  ...summary(over),
  createdBy: "Rohan Mehta",
  modified: "2026-12-16 10:00:00.000000",
  weekList: [{ week: 1, start: "2020-01-01", end: "2020-01-07", days: [] }],
});
let plan = summary();
const serve = (post?: () => unknown) =>
  request.mockImplementation(
    async (path: string, opts?: { method?: string }) => {
      if (opts?.method === "POST")
        return post ? post() : { data: { done: true } };
      if (path.includes("/workout-plans/")) return { data: detail(plan) };
      if (path.endsWith("/workout-plans")) return { data: { plans: [plan] } };
      return { data: {} };
    },
  );
const show = (canEnd = true, canExtend = true) =>
  renderWithProviders(
    <PlanPanel canEnd={canEnd} canExtend={canExtend} patientId="FXO-1" />,
  );
const posts = () => request.mock.calls.filter((c) => c[1]?.method === "POST");

describe("ADM-086 end and extend a plan", () => {
  it("TC-ADM-086-01 End plan needs a reason, sends it with the plan version and an Idempotency-Key, and reloads", async () => {
    plan = summary();
    serve();
    show();
    const u = userEvent.setup();
    await u.click(await screen.findByRole("button", { name: "End plan" }));
    const confirm = screen.getAllByRole("button", { name: "End plan" }).at(-1)!;
    expect(confirm).toBeDisabled();
    await u.click(screen.getByRole("radio", { name: "Medical advice" }));
    await u.click(confirm);
    await waitFor(() => expect(posts()).toHaveLength(1));
    const [path, opts] = posts()[0];
    expect(path).toBe("/api/workout-plans/P1/end");
    expect(opts.body).toEqual({
      modified: "2026-12-16 10:00:00.000000",
      reason: "Medical advice",
      note: null,
    });
    expect(opts.headers["Idempotency-Key"]).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("TC-ADM-086-02 with Other the text is required and limited to 200 characters", async () => {
    serve();
    show();
    const u = userEvent.setup();
    await u.click(await screen.findByRole("button", { name: "End plan" }));
    await u.click(screen.getByRole("radio", { name: "Other" }));
    const confirm = screen.getAllByRole("button", { name: "End plan" }).at(-1)!;
    expect(confirm).toBeDisabled();
    await u.type(screen.getByPlaceholderText("Tell us why"), "x".repeat(201));
    expect(confirm).toBeDisabled();
    expect(screen.getByText("Use 200 characters or fewer.")).toBeVisible();
    await u.clear(screen.getByPlaceholderText("Tell us why"));
    await u.type(screen.getByPlaceholderText("Tell us why"), "Moved abroad");
    expect(confirm).toBeEnabled();
  });

  it("TC-ADM-086-03 Extend accepts 1 to 4 weeks and refuses 0 and 5", async () => {
    serve();
    show();
    const u = userEvent.setup();
    await u.click(await screen.findByRole("button", { name: "Extend plan" }));
    const box = screen.getByLabelText("Weeks to add (1 to 4)");
    const go = () =>
      screen.getAllByRole("button", { name: "Extend plan" }).at(-1)!;
    for (const bad of ["0", "5"]) {
      await u.clear(box);
      await u.type(box, bad);
      await u.click(go());
      expect(screen.getByText("Enter a number from 1 to 4.")).toBeVisible();
    }
    expect(posts()).toHaveLength(0);
    await u.clear(box);
    await u.type(box, "3");
    await u.click(go());
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][0]).toBe("/api/workout-plans/P1/extend");
    expect(posts()[0][1].body).toMatchObject({ weeks: 3 });
  });

  it("TC-ADM-086-04 a finished, queued or draft plan offers neither End nor Extend", async () => {
    for (const over of [
      { endDate: "2020-02-01" },
      { startDate: "2099-01-01" },
      { endedOn: "2020-01-05" },
      { status: "Draft" },
    ]) {
      plan = summary(over);
      serve();
      show();
      await screen.findByRole("heading", { name: "Starter" });
      expect(screen.queryByRole("button", { name: "End plan" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Extend plan" })).toBeNull();
      cleanup();
    }
  });

  it("TC-ADM-086-05 a server error keeps the dialog open, shows no success and does not reload", async () => {
    plan = summary();
    serve(() => {
      throw new AppError({ kind: "server", status: 500 });
    });
    show();
    const u = userEvent.setup();
    await u.click(await screen.findByRole("button", { name: "End plan" }));
    await u.click(screen.getByRole("radio", { name: "Medical advice" }));
    await u.click(screen.getAllByRole("button", { name: "End plan" }).at(-1)!);
    expect(
      await screen.findByText("We could not end the plan. Try again."),
    ).toBeVisible();
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(screen.queryByText("Plan ended")).toBeNull();
  });

  it("TC-ADM-086-09 the server's can_end and can_extend decide when it sends them", async () => {
    plan = summary();
    request.mockImplementation(async (path: string) =>
      path.includes("/workout-plans/")
        ? { data: { ...detail(plan), canEnd: false, canExtend: true } }
        : { data: { plans: [plan] } },
    );
    show();
    expect(
      await screen.findByRole("button", { name: "Extend plan" }),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "End plan" })).toBeNull();
  });

  it("TC-ADM-086-06 without workout_plan.end or workout_plan.edit the buttons are absent", async () => {
    plan = summary();
    serve();
    show(false, false);
    await screen.findByRole("heading", { name: "Starter" });
    expect(screen.queryByRole("button", { name: "End plan" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Extend plan" })).toBeNull();
    cleanup();
    show(false, true);
    expect(
      await screen.findByRole("button", { name: "Extend plan" }),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "End plan" })).toBeNull();
  });
});
