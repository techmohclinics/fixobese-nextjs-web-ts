import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import ExercisesMaster from "@/components/masters/exercises-master";
import BodyPartsMaster from "@/components/masters/body-parts-master";
import FocusMaster from "@/components/masters/focus-master";
import ActivitySettingsScreen from "@/components/masters/activity-settings";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  navigation.reset("/exercise-masters");
  cleanup();
  vi.clearAllMocks();
});

const exercise = (over: object = {}) => ({
  id: "Wall Sit",
  modified: "m1",
  updated: "2026-12-10T10:00:00Z",
  name: "Wall Sit",
  bodyPart: "Legs",
  type: "Strength",
  tracking: "Duration",
  sets: null,
  reps: null,
  weight: null,
  duration: 90,
  equipment: null,
  description: null,
  video: null,
  shown: false,
  active: true,
  addedBy: "Super-admin",
  ...over,
});
type Init = { method?: string; body?: Record<string, unknown> };
const serve = (
  rows: object[],
  options: object,
  post?: (b: Record<string, unknown>) => unknown,
) =>
  request.mockImplementation(async (_p: string, init?: Init) =>
    init?.method === "POST"
      ? post
        ? post(init.body ?? {})
        : { data: {} }
      : { data: { rows, options } },
  );
const posts = () => request.mock.calls.filter((c) => c[1]?.method === "POST");
const OPTS = { bodyParts: ["Arms", "Legs"] };

describe("ADM-092 exercises list", () => {
  it("TC-ADM-092-01 (axe, no violations) columns, the default target by tracking, Added by wording", async () => {
    serve(
      [
        exercise(),
        exercise({
          id: "Squat",
          name: "Squat",
          tracking: "Sets × reps + weight",
          sets: 3,
          reps: 10,
          weight: 5,
          duration: null,
          shown: true,
          addedBy: "Rohan Desai",
        }),
        exercise({
          id: "Skip",
          name: "Skip",
          tracking: "Reps only",
          reps: 60,
          duration: null,
          addedBy: "Admin",
          active: false,
        }),
      ],
      OPTS,
    );
    renderWithProviders(<ExercisesMaster />);
    const wall = (await screen.findByText("Wall Sit")).closest("tr")!;
    expect(wall).toHaveTextContent("1 h 30 min");
    expect(wall).toHaveTextContent("Super-admin");
    expect(screen.getByText("Squat").closest("tr")).toHaveTextContent(
      "3 sets × 10 reps · 5 kg",
    );
    expect(screen.getByText("Squat").closest("tr")).toHaveTextContent(
      "Rohan Desai",
    );
    expect(screen.getByText("Skip").closest("tr")).toHaveTextContent("60 reps");
    expect(screen.getByText("Skip").closest("tr")).toHaveTextContent(
      "Inactive",
    );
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

  it("TC-ADM-092-02 the filters narrow the list", async () => {
    serve(
      [
        exercise(),
        exercise({
          id: "B",
          name: "Bike",
          type: "Cardio",
          bodyPart: "Legs",
          active: false,
        }),
      ],
      OPTS,
    );
    const u = userEvent.setup();
    renderWithProviders(<ExercisesMaster />);
    await screen.findByText("Wall Sit");
    await u.selectOptions(screen.getByLabelText("Type"), "Cardio");
    expect(screen.queryByText("Wall Sit")).toBeNull();
    expect(screen.getByText("Bike")).toBeVisible();
    await u.selectOptions(screen.getByLabelText("Type"), "All");
    await u.selectOptions(screen.getByLabelText("Status"), "Active");
    expect(screen.queryByText("Bike")).toBeNull();
  });

  it("TC-ADM-092-06 no exercises says so and keeps the New exercise button", async () => {
    serve([], OPTS);
    renderWithProviders(<ExercisesMaster />);
    expect(await screen.findByText("No exercises yet")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "+ New exercise" }),
    ).toBeVisible();
  });

  it("TC-ADM-092-08 a failed read shows the shared error", async () => {
    request.mockRejectedValueOnce(
      new AppError({ kind: "server", status: 500 }),
    );
    renderWithProviders(<ExercisesMaster />);
    expect(
      await screen.findByRole("button", { name: /try again/i }),
    ).toBeVisible();
  });
});

describe("ADM-093 exercise form", () => {
  const open = async (rows: object[] = []) => {
    serve(rows, OPTS, () => ({ data: {} }));
    const u = userEvent.setup();
    renderWithProviders(<ExercisesMaster />);
    await u.click(
      await screen.findByRole("button", { name: "+ New exercise" }),
    );
    return { u, dialog: await screen.findByRole("dialog") };
  };

  it("TC-ADM-093-01 name, body part, type and tracking are mandatory and nothing is sent", async () => {
    const { u, dialog } = await open();
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await within(dialog).findByText("Please enter Exercise");
    for (const text of [
      "Please select Body part",
      "Please select Type",
      "Please select Tracking",
    ])
      expect(within(dialog).getByText(text)).toBeVisible();
    expect(posts()).toHaveLength(0);
  });

  it("TC-ADM-093-03 the default-target inputs follow the tracking", async () => {
    const { u, dialog } = await open();
    const track = within(dialog).getByLabelText(/Tracking/);
    await u.selectOptions(track, "Sets × reps + weight");
    expect(within(dialog).getByLabelText("Sets")).toBeVisible();
    expect(within(dialog).getByLabelText("Reps")).toBeVisible();
    expect(within(dialog).getByLabelText("Weight (kg)")).toBeVisible();
    await u.selectOptions(track, "Reps only");
    expect(within(dialog).queryByLabelText("Sets")).toBeNull();
    expect(within(dialog).getByLabelText("Reps")).toBeVisible();
    await u.selectOptions(track, "Duration");
    expect(within(dialog).getByLabelText("Hours")).toBeVisible();
    expect(within(dialog).getByLabelText("Minutes")).toBeVisible();
  });

  it("TC-ADM-093-04 out-of-range targets and a non-https link show inline errors", async () => {
    const { u, dialog } = await open();
    await u.type(within(dialog).getByLabelText(/^Exercise/), "Step-ups");
    await u.selectOptions(within(dialog).getByLabelText(/Body part/), "Legs");
    await u.selectOptions(within(dialog).getByLabelText(/^Type/), "Strength");
    await u.selectOptions(
      within(dialog).getByLabelText(/Tracking/),
      "Sets × reps + weight",
    );
    await u.type(within(dialog).getByLabelText("Sets"), "11");
    await u.type(within(dialog).getByLabelText("Reps"), "201");
    await u.type(within(dialog).getByLabelText("Weight (kg)"), "12.25");
    await u.type(
      within(dialog).getByLabelText("Demo video link"),
      "http://x.test/v",
    );
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    for (const m of [
      "Enter sets from 1 to 10.",
      "Enter reps from 1 to 200.",
      "Enter a weight from 0 to 300 kg with one decimal.",
      "Enter a valid https link.",
    ])
      expect(await within(dialog).findByText(m)).toBeVisible();
    expect(posts()).toHaveLength(0);
  });

  it("TC-ADM-093-07 a new exercise sends the values the tracking uses; Shown to patients is left to the ERP unless touched", async () => {
    const { u, dialog } = await open();
    await u.type(within(dialog).getByLabelText(/^Exercise/), "  Step-ups ");
    await u.selectOptions(within(dialog).getByLabelText(/Body part/), "Legs");
    await u.selectOptions(within(dialog).getByLabelText(/^Type/), "Cardio");
    expect(
      within(dialog).getByRole("switch", { name: /Shown to patients/ }),
    ).toBeChecked();
    await u.selectOptions(
      within(dialog).getByLabelText(/Tracking/),
      "Sets × reps",
    );
    await u.type(within(dialog).getByLabelText("Sets"), "3");
    await u.type(within(dialog).getByLabelText("Reps"), "12");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toMatchObject({
      name: "Step-ups",
      bodyPart: "Legs",
      type: "Cardio",
      tracking: "Sets × reps",
      sets: 3,
      reps: 12,
      weight: null,
      duration: null,
      shown: null,
      active: true,
    });
    expect(posts()[0][1].body).not.toHaveProperty("id");
  });

  it("TC-ADM-093-08 an edit sends id and modified, hours and minutes become minutes; a server field error shows on the field", async () => {
    serve([exercise()], OPTS, () => {
      throw new AppError({
        kind: "validation",
        status: 422,
        fieldErrors: { name: ["A record with this name already exists."] },
      });
    });
    const u = userEvent.setup();
    renderWithProviders(<ExercisesMaster />);
    await u.click(await screen.findByText("Wall Sit"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText("Hours")).toHaveValue("1");
    expect(within(dialog).getByLabelText("Minutes")).toHaveValue("30");
    await u.clear(within(dialog).getByLabelText("Minutes"));
    await u.type(within(dialog).getByLabelText("Minutes"), "45");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toMatchObject({
      id: "Wall Sit",
      modified: "m1",
      duration: 105,
      shown: false,
    });
    expect(
      await within(dialog).findByText(
        "A record with this name already exists.",
      ),
    ).toBeVisible();
  });
});

describe("ADM-094 body parts", () => {
  const part = (over: object = {}) => ({
    id: "Legs",
    modified: "m",
    updated: "2026-12-10T10:00:00Z",
    name: "Legs",
    active: true,
    inUse: true,
    usedByActive: true,
    ...over,
  });
  it("TC-ADM-094-01 lists name, whether active exercises use it, and status; empty text", async () => {
    serve(
      [
        part(),
        part({ id: "Arms", name: "Arms", usedByActive: false, active: false }),
      ],
      {},
    );
    renderWithProviders(<BodyPartsMaster />);
    expect((await screen.findByText("Legs")).closest("tr")).toHaveTextContent(
      "Yes",
    );
    expect(screen.getByText("Arms").closest("tr")).toHaveTextContent(
      "Inactive",
    );
    cleanup();
    serve([], {});
    renderWithProviders(<BodyPartsMaster />);
    expect(await screen.findByText("No body parts yet")).toBeVisible();
  });
  it("TC-ADM-094-02 the name is mandatory and up to 30 characters", async () => {
    serve([], {});
    const u = userEvent.setup();
    renderWithProviders(<BodyPartsMaster />);
    await u.click(
      await screen.findByRole("button", { name: "+ New body part" }),
    );
    const dialog = await screen.findByRole("dialog");
    await u.type(
      within(dialog).getByLabelText(/Body part/),
      "x".repeat(31).slice(0, 30),
    );
    await u.clear(within(dialog).getByLabelText(/Body part/));
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText(
        "Enter a unique name of up to 30 characters.",
      ),
    ).toBeVisible();
    expect(posts()).toHaveLength(0);
  });
  it("TC-ADM-094-03 a body part used by an active exercise cannot be switched off here", async () => {
    serve([part()], {});
    const u = userEvent.setup();
    renderWithProviders(<BodyPartsMaster />);
    await u.click(await screen.findByText("Legs"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText("Status")).toBeDisabled();
    expect(
      within(dialog).getByText(/Make those exercises inactive first/),
    ).toBeVisible();
  });
});

describe("ADM-095 workout focus", () => {
  it("TC-ADM-095-01 lists order, focus and status; the save sends the order as a number", async () => {
    serve(
      [
        {
          id: "Upper body",
          modified: "m",
          updated: "2026-12-10T10:00:00Z",
          name: "Upper body",
          order: 1,
          active: true,
        },
      ],
      {},
      () => ({ data: {} }),
    );
    const u = userEvent.setup();
    renderWithProviders(<FocusMaster />);
    expect(
      (await screen.findByText("Upper body")).closest("tr"),
    ).toHaveTextContent("1");
    await u.click(screen.getByRole("button", { name: "+ New focus" }));
    const dialog = await screen.findByRole("dialog");
    await u.type(within(dialog).getByLabelText(/^Focus/), "Legs");
    await u.type(within(dialog).getByLabelText("Order"), "2");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toEqual({
      name: "Legs",
      order: 2,
      active: true,
    });
  });
  it("TC-ADM-095-02 order must be a whole number and no focus shows the empty text", async () => {
    serve([], {});
    const u = userEvent.setup();
    renderWithProviders(<FocusMaster />);
    expect(await screen.findByText("No workout focus yet")).toBeVisible();
    await u.click(screen.getByRole("button", { name: "+ New focus" }));
    const dialog = await screen.findByRole("dialog");
    await u.type(within(dialog).getByLabelText(/^Focus/), "Legs");
    await u.type(within(dialog).getByLabelText("Order"), "1.5");
    await u.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText("Enter a whole number from 0 to 9999."),
    ).toBeVisible();
  });
});

describe("ADM-096 activity settings", () => {
  const stored = {
    planWeeks: 4,
    endingSoonDays: 7,
    backdatedDays: 2,
    personalPlan: true,
    inactivityDays: 5,
    undoWindow: "Until the end of the same day",
    modified: "m1",
  };
  const serveSettings = (post?: (b: Record<string, unknown>) => unknown) =>
    request.mockImplementation(async (_p: string, init?: Init) =>
      init?.method === "POST" ? post!(init.body ?? {}) : { data: stored },
    );

  it("TC-ADM-096-01 shows the stored values and the fixed undo window", async () => {
    serveSettings();
    renderWithProviders(<ActivitySettingsScreen canEdit />);
    expect(
      await screen.findByLabelText("Default plan length (weeks)"),
    ).toHaveValue("4");
    expect(
      screen.getByLabelText("Ending soon warning (days before the end date)"),
    ).toHaveValue("7");
    expect(screen.getByLabelText("Back-dated marking (past days)")).toHaveValue(
      "2",
    );
    expect(
      screen.getByLabelText(
        "Inactivity flag (planned days with nothing marked)",
      ),
    ).toHaveValue("5");
    expect(screen.getByText("Until the end of the same day")).toBeVisible();
    expect(screen.getByRole("switch", { name: "Personal plan" })).toBeChecked();
  });

  it("TC-ADM-096-02 out-of-range values show errors and nothing is sent; 0 shows the Today only helper", async () => {
    serveSettings();
    const u = userEvent.setup();
    renderWithProviders(<ActivitySettingsScreen canEdit />);
    const plan = await screen.findByLabelText("Default plan length (weeks)");
    await u.clear(plan);
    await u.type(plan, "13");
    const back = screen.getByLabelText("Back-dated marking (past days)");
    await u.clear(back);
    await u.type(back, "0");
    expect(screen.getByText("0 means today only.")).toBeVisible();
    const inactive = screen.getByLabelText(
      "Inactivity flag (planned days with nothing marked)",
    );
    await u.clear(inactive);
    await u.type(inactive, "1");
    await u.click(screen.getByRole("button", { name: "Save settings" }));
    expect(
      await screen.findByText("Enter a number from 1 to 12."),
    ).toBeVisible();
    expect(screen.getByText("Enter a number from 2 to 14.")).toBeVisible();
    expect(posts()).toHaveLength(0);
  });

  it("TC-ADM-096-04 save sends the five settings with the modified token; success shows the new values", async () => {
    serveSettings(() => ({
      data: { ...stored, planWeeks: 6, modified: "m2" },
    }));
    const u = userEvent.setup();
    renderWithProviders(<ActivitySettingsScreen canEdit />);
    const plan = await screen.findByLabelText("Default plan length (weeks)");
    await u.clear(plan);
    await u.type(plan, "6");
    await u.click(screen.getByRole("switch", { name: "Personal plan" }));
    await u.click(screen.getByRole("button", { name: "Save settings" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][1].body).toEqual({
      planWeeks: 6,
      endingSoonDays: 7,
      backdatedDays: 2,
      inactivityDays: 5,
      personalPlan: false,
      modified: "m1",
    });
    await waitFor(() =>
      expect(screen.getByLabelText("Default plan length (weeks)")).toHaveValue(
        "6",
      ),
    );
  });

  it("TC-ADM-096-05 view only: fields are read-only, no Save, and a notice", async () => {
    serveSettings();
    renderWithProviders(<ActivitySettingsScreen canEdit={false} />);
    expect(
      await screen.findByLabelText("Default plan length (weeks)"),
    ).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save settings" })).toBeNull();
    expect(
      screen.getByText("Only the Business Admin can change these settings."),
    ).toBeVisible();
  });

  it("TC-ADM-096-06 a stale token shows the conflict message and reloads", async () => {
    serveSettings(() => {
      throw new AppError({ kind: "conflict", status: 409, code: "conflict" });
    });
    const u = userEvent.setup();
    renderWithProviders(<ActivitySettingsScreen canEdit />);
    await screen.findByLabelText("Default plan length (weeks)");
    await u.click(screen.getByRole("button", { name: "Save settings" }));
    await screen.findByRole("alert");
    await waitFor(() =>
      expect(
        request.mock.calls.filter((c) => c[1]?.method !== "POST").length,
      ).toBeGreaterThan(1),
    );
  });

  it("TC-ADM-096-07 a failed load shows the error with Try again", async () => {
    request.mockRejectedValue(new AppError({ kind: "server", status: 500 }));
    renderWithProviders(<ActivitySettingsScreen canEdit />);
    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeVisible();
  });
});

describe("ADM-094 body parts: count of active exercises (guide v4)", () => {
  it("TC-ADM-094-08 shows how many active exercises use a body part, and falls back to Yes or No without a count", async () => {
    const part = (id: string, over: object) => ({
      id,
      modified: "m",
      updated: "2026-12-10T10:00:00Z",
      name: id,
      active: true,
      inUse: true,
      usedByActive: false,
      ...over,
    });
    serve(
      [
        part("Legs", { usedByActive: true, usedByActiveCount: 4 }),
        part("Back", { usedByActive: true, usedByActiveCount: 1 }),
        part("Arms", { usedByActiveCount: 0 }),
        part("Core", { usedByActive: true }),
      ],
      {},
    );
    renderWithProviders(<BodyPartsMaster />);
    expect((await screen.findByText("Legs")).closest("tr")).toHaveTextContent(
      "Used by 4 active exercises",
    );
    expect(screen.getByText("Back").closest("tr")).toHaveTextContent(
      "Used by 1 active exercise",
    );
    expect(screen.getByText("Arms").closest("tr")).toHaveTextContent("No");
    expect(screen.getByText("Core").closest("tr")).toHaveTextContent("Yes");
  });
});
