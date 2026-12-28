import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import { clinicToday } from "@/lib/patient/datetime";
import { addDays } from "@/lib/trainer/marking-rules";
import PlanBuilder from "@/components/trainer/plan-builder";

vi.mock("next/navigation", async () => await import("@/test/mock-navigation"));
const request = vi.fn();
vi.mock("@/lib/api/client", async (orig) => ({
  ...(await orig<object>()),
  apiRequest: (...args: unknown[]) => request(...args),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const today = clinicToday();
const start = addDays(today, 7);
const lib = (id: string, tracking: string, o: object = {}) => ({
  id,
  name: id,
  bodyPart: "Legs",
  type: "Strength",
  tracking,
  sets: 3,
  reps: 12,
  weight: 10,
  duration: null,
  active: true,
  ...o,
});
const LIBRARY = [
  lib("Squat", "Sets × reps + weight"),
  lib("Plank", "Duration", {
    sets: null,
    reps: null,
    weight: null,
    duration: 2,
  }),
  lib("Old", "Sets × reps", { active: false }),
];
const FOCUSES = [
  { id: "Legs", name: "Legs", order: 1, active: true },
  { id: "Arms", name: "Arms", order: 2, active: true },
];
const draft = (o: object = {}) => ({
  id: "WP-1",
  patient: "FX-1",
  name: "Starter",
  status: "Draft",
  startDate: start,
  endDate: addDays(start, 27),
  weeks: 4,
  modified: "2026-12-16T11:02:45.118204",
  trainerName: "Rohan",
  editedBy: null,
  editedByAdmin: false,
  canEditFrom: null,
  canEnd: false,
  canExtend: false,
  endedOn: null,
  days: [],
  ...o,
});
const answers =
  (extra: Record<string, unknown> = {}) =>
  async (url: string, opts?: { method?: string; body?: unknown }) => {
    if (url in extra) {
      const v = extra[url];
      if (typeof v === "function") return v(opts);
      return v;
    }
    if (url === "/api/masters/exercises") return { data: { rows: LIBRARY } };
    if (url === "/api/masters/workout-focuses")
      return { data: { rows: FOCUSES } };
    if (url === "/api/patients/FX-1")
      return { data: { header: { name: "Anita Rao" } } };
    if (url === "/api/trainer/plans/defaults")
      return { data: { startDate: start, weeks: 4, trainerName: "Rohan" } };
    if (url === "/api/patients/FX-1/workout-plans")
      return { data: { plans: [] } };
    throw new Error("unexpected " + url);
  };
const show = (planId: string | null = null) => {
  navigation.reset("/patients/FX-1/plan");
  return renderWithProviders(
    <PlanBuilder canEnd patientId="FX-1" planId={planId} />,
  );
};
const posts = (path: string) =>
  request.mock.calls.filter((c) => c[0] === path && c[1]?.method === "POST");
const addSquat = async () => {
  await userEvent.click(await screen.findByRole("button", { name: /^Mon /i }));
  await userEvent.click(screen.getByRole("button", { name: "+ Add exercise" }));
  await userEvent.click(
    await screen.findByRole("checkbox", { name: /^Squat/ }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Add 1 exercise" }));
};

describe("TRN-014 to TRN-019 plan builder", () => {
  it("TC-TRN-014-01 a new plan opens with the ERP's defaults: today's patient name, the start date and weeks, and the end date worked out as start + weeks × 7 − 1", async () => {
    request.mockImplementation(answers());
    show();
    expect(
      await screen.findByRole("heading", { name: "Create plan" }),
    ).toBeVisible();
    expect(screen.getByText("Anita Rao")).toBeVisible();
    expect(screen.getByLabelText("Start date")).toHaveValue(start);
    expect(screen.getByLabelText("Number of weeks")).toHaveValue("4");
    expect(
      screen.getByText(new RegExp(addDays(start, 27).slice(0, 4))),
    ).toBeVisible();
    expect(screen.getByRole("tab", { name: /^Week 1/ })).toBeVisible();
    expect(screen.getAllByRole("tab")).toHaveLength(4);
  });

  it("TC-TRN-014-02 the plan name is required (error, nothing sent) and stops at 40 characters with a counter", async () => {
    request.mockImplementation(answers());
    show();
    await userEvent.click(
      await screen.findByRole("button", { name: "Save draft" }),
    );
    expect(await screen.findByText("Enter a plan name.")).toBeVisible();
    expect(posts("/api/trainer/plans/save")).toHaveLength(0);
    await userEvent.type(screen.getByLabelText(/Plan name/), "x".repeat(45));
    expect(screen.getByLabelText(/Plan name/)).toHaveValue("x".repeat(40));
    expect(screen.getByText("40/40")).toBeVisible();
  });

  it("TC-TRN-014-03 a start date in the past is refused before anything is sent", async () => {
    request.mockImplementation(answers());
    show();
    await userEvent.type(await screen.findByLabelText(/Plan name/), "Starter");
    const date = screen.getByLabelText("Start date");
    fireEvent.change(date, { target: { value: addDays(today, -1) } });
    await userEvent.click(screen.getByRole("button", { name: "Save draft" }));
    expect(
      await screen.findByText("Start date can't be in the past."),
    ).toBeVisible();
    expect(posts("/api/trainer/plans/save")).toHaveLength(0);
  });

  it("TC-TRN-015-04 a workout day shows its summary ('Legs · 1 exercise'), and a rest day 'Rest day · nothing assigned'", async () => {
    request.mockImplementation(answers());
    show();
    await addSquat();
    await userEvent.selectOptions(screen.getByLabelText("Focus"), "Legs");
    expect(screen.getByText("Legs · 1 exercise")).toBeVisible();
    await userEvent.selectOptions(screen.getByLabelText("Day type"), "rest");
    // The day had content: a question first.
    await userEvent.click(
      await screen.findByRole("button", { name: "Make rest day" }),
    );
    expect(
      await screen.findByText("Rest day · nothing assigned"),
    ).toBeVisible();
  });

  it("TC-TRN-016-01 the picker lists only active exercises, marks ones already on the day, and adds the picked exercise with the library's targets", async () => {
    request.mockImplementation(answers());
    show();
    await addSquat();
    expect(await screen.findByLabelText("Sets")).toHaveValue("3");
    expect(screen.getByLabelText("Reps")).toHaveValue("12");
    expect(screen.getByLabelText("Weight (kg)")).toHaveValue("10");
    await userEvent.click(
      screen.getByRole("button", { name: "+ Add exercise" }),
    );
    expect(await screen.findByText(/Already added/)).toBeVisible();
    expect(
      screen.queryByRole("checkbox", { name: /^Old/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /^Squat/ })).toBeDisabled();
  });

  it("TC-TRN-017-03 reps 201 shows 'Enter reps from 1 to 200.' on the row", async () => {
    request.mockImplementation(answers());
    show();
    await addSquat();
    await userEvent.clear(screen.getByLabelText("Reps"));
    await userEvent.type(screen.getByLabelText("Reps"), "201");
    await userEvent.type(screen.getByLabelText(/Plan name/), "Starter");
    await userEvent.click(screen.getByRole("button", { name: "Save draft" }));
    expect(
      await screen.findAllByText("Enter reps from 1 to 200."),
    ).not.toHaveLength(0);
    expect(posts("/api/trainer/plans/save")).toHaveLength(0);
  });

  it("TC-TRN-017-08 an exercise can be moved down with the buttons and the new position is announced; removing offers Undo", async () => {
    request.mockImplementation(answers());
    show();
    await addSquat();
    await userEvent.click(
      screen.getByRole("button", { name: "+ Add exercise" }),
    );
    await userEvent.click(
      await screen.findByRole("checkbox", { name: /^Plank/ }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Add 1 exercise" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Move Squat down" }),
    );
    expect(
      screen.getByText("Squat moved to position 2 of 2"),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove Plank" }));
    expect(await screen.findByText("Exercise removed")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.getByLabelText(/Plank, exercise/)).toBeInTheDocument();
  });

  it("TC-TRN-019-01 Save draft sends the plan in the portal's names (days from the start date), then the draft keeps its id and modified for the next save", async () => {
    let n = 0;
    request.mockImplementation(
      answers({
        "/api/trainer/plans/save": async () => {
          n += 1;
          return { data: draft({ modified: `m${n}` }) };
        },
      }),
    );
    show();
    await userEvent.type(await screen.findByLabelText(/Plan name/), "Starter");
    await userEvent.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() =>
      expect(posts("/api/trainer/plans/save")).toHaveLength(1),
    );
    const first = posts("/api/trainer/plans/save")[0][1].body;
    expect(first).toMatchObject({
      patient: "FX-1",
      planName: "Starter",
      startDate: start,
      weeks: 4,
    });
    expect(first).not.toHaveProperty("plan");
    expect(first.days).toHaveLength(28);
    expect(await screen.findByText("Draft saved")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() =>
      expect(posts("/api/trainer/plans/save")).toHaveLength(2),
    );
    expect(posts("/api/trainer/plans/save")[1][1].body).toMatchObject({
      plan: "WP-1",
      modified: "m1",
    });
  });

  it("TC-TRN-019-03 Publish with empty days lists the problems with links and sends nothing", async () => {
    request.mockImplementation(answers());
    show();
    await userEvent.type(await screen.findByLabelText(/Plan name/), "Starter");
    await userEvent.click(screen.getByRole("button", { name: "Publish" }));
    expect(await screen.findByText("56 problems to fix")).toBeVisible();
    expect(
      screen.getAllByRole("button", { name: /Week 1, Mon: choose a focus/ }),
    ).not.toHaveLength(0);
    expect(posts("/api/trainer/plans/save")).toHaveLength(0);
    expect(posts("/api/trainer/plans/publish")).toHaveLength(0);
  });

  it("TC-TRN-019-05 a complete one-week plan is saved, then published with an Idempotency-Key and the saved modified; the success toast follows the ERP's answer", async () => {
    request.mockImplementation(
      answers({
        "/api/trainer/plans/defaults": {
          data: { startDate: start, weeks: 1, trainerName: "Rohan" },
        },
        "/api/trainer/plans/save": {
          data: draft({ weeks: 1, modified: "m1" }),
        },
        "/api/trainer/plans/publish": {
          data: draft({ weeks: 1, status: "Published" }),
        },
      }),
    );
    show();
    await userEvent.type(await screen.findByLabelText(/Plan name/), "Starter");
    // Seven days: Monday has the exercise, the rest are rest days.
    for (let d = 1; d <= 7; d++) {
      const heading = screen.getAllByRole("button", {
        name: /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) /,
      })[d - 1];
      await userEvent.click(heading);
      if (d === 1) {
        await userEvent.click(
          screen.getByRole("button", { name: "+ Add exercise" }),
        );
        await userEvent.click(
          await screen.findByRole("checkbox", { name: /^Squat/ }),
        );
        await userEvent.click(
          screen.getByRole("button", { name: "Add 1 exercise" }),
        );
        await userEvent.selectOptions(screen.getByLabelText("Focus"), "Legs");
      } else {
        const open = screen.getAllByLabelText("Day type");
        await userEvent.selectOptions(open[open.length - 1], "rest");
      }
    }
    await userEvent.click(screen.getByRole("button", { name: "Publish" }));
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Publish",
      }),
    );
    await waitFor(() =>
      expect(posts("/api/trainer/plans/publish")).toHaveLength(1),
    );
    const call = posts("/api/trainer/plans/publish")[0][1];
    expect(call.body).toEqual({ plan: "WP-1", modified: "m1" });
    expect(call.headers["Idempotency-Key"]).toBeTruthy();
    expect(posts("/api/trainer/plans/save")).toHaveLength(1);
    expect(await screen.findByText("Plan published")).toBeVisible();
  });
});

describe("TRN-020 to TRN-022 published plan", () => {
  const published = (o: object = {}) =>
    draft({
      status: "Published",
      startDate: addDays(today, -2),
      endDate: addDays(today, 25),
      weeks: 4,
      canEditFrom: today,
      canEnd: true,
      canExtend: true,
      days: Array.from({ length: 28 }, (_, i) => ({
        week: Math.floor(i / 7) + 1,
        day: (i % 7) + 1,
        date: addDays(addDays(today, -2), i),
        weekday: "Mon",
        rest: false,
        focus: "Legs",
        exercises: [
          {
            row: `r${i}`,
            exercise: "Squat",
            name: "Squat",
            bodyPart: "Legs",
            tracking: "SETS_REPS_WEIGHT",
            sets: 3,
            reps: 12,
            weight: 10,
            duration: null,
            note: null,
          },
        ],
      })),
      ...o,
    });
  const open = (plan = published()) => {
    request.mockImplementation(
      answers({ "/api/trainer/plans/WP-1": { data: plan } }),
    );
    return show("WP-1");
  };

  it("TC-TRN-020-01 days before today are locked ('Past days can't be changed'); start date and weeks cannot be changed; today and later can", async () => {
    open();
    expect(
      await screen.findByRole("heading", { name: "Edit plan" }),
    ).toBeVisible();
    expect(screen.getByLabelText("Start date")).toBeDisabled();
    expect(screen.getByLabelText("Number of weeks")).toBeDisabled();
    expect(screen.getByText("Published")).toBeVisible();
    const days = screen.getAllByRole("button", {
      name: /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) /,
    });
    expect(
      within(days[0]).getByText("Past days can't be changed"),
    ).toBeVisible();
    expect(
      within(days[1]).getByText("Past days can't be changed"),
    ).toBeVisible();
    expect(
      within(days[2]).queryByText("Past days can't be changed"),
    ).not.toBeInTheDocument();
  });

  it("TC-TRN-020-07 Save changes sends the row names and only days from today on, with an Idempotency-Key; 'nothing changed' is said when the ERP changed nothing", async () => {
    request.mockImplementation(
      answers({
        "/api/trainer/plans/WP-1": { data: published() },
        "/api/trainer/plans/edit": {
          data: { changed: false, plan: published() },
        },
      }),
    );
    show("WP-1");
    await userEvent.click(
      await screen.findByRole("button", { name: "Save changes" }),
    );
    await waitFor(() =>
      expect(posts("/api/trainer/plans/edit")).toHaveLength(1),
    );
    const call = posts("/api/trainer/plans/edit")[0][1];
    expect(call.headers["Idempotency-Key"]).toBeTruthy();
    expect(call.body).toMatchObject({
      plan: "WP-1",
      modified: "2026-12-16T11:02:45.118204",
      planName: "Starter",
    });
    expect(call.body.days).toHaveLength(26);
    expect(call.body.days[0].exercises[0]).toMatchObject({
      row: "r2",
      exercise: "Squat",
    });
    expect(await screen.findByText("Nothing changed")).toBeVisible();
  });

  it("TC-TRN-020-08 a stale save keeps the trainer's edits on the page and offers Reload", async () => {
    request.mockImplementation(
      answers({
        "/api/trainer/plans/WP-1": { data: published() },
        "/api/trainer/plans/edit": async () => {
          throw new AppError({
            kind: "conflict",
            code: "conflict",
            status: 409,
          });
        },
      }),
    );
    show("WP-1");
    await userEvent.type(await screen.findByLabelText(/Plan name/), "!");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(
      await screen.findByText(
        "This plan was changed by someone else. Reload to see the latest version.",
      ),
    ).toBeVisible();
    expect(screen.getByLabelText(/Plan name/)).toHaveValue("Starter!");
    expect(screen.getByRole("button", { name: "Reload" })).toBeVisible();
  });

  it("TC-TRN-022-01 an Admin's last edit shows 'Edited by Meera Shah (Admin)'; the trainer's own edit shows nothing", async () => {
    open(published({ editedBy: "Meera Shah", editedByAdmin: true }));
    expect(
      await screen.findByText("Edited by Meera Shah (Admin)"),
    ).toBeVisible();
    cleanup();
    open(published({ editedBy: "Rohan", editedByAdmin: false }));
    await screen.findByRole("heading", { name: "Edit plan" });
    expect(screen.queryByText(/Edited by/)).not.toBeInTheDocument();
  });

  it("TC-TRN-021-01 End plan and Extend plan show when the ERP says the plan allows them (and End plan only with the capability)", async () => {
    open();
    expect(
      await screen.findByRole("button", { name: "End plan" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Extend plan" })).toBeVisible();
    cleanup();
    open(published({ canEnd: false, canExtend: false }));
    await screen.findByRole("heading", { name: "Edit plan" });
    expect(
      screen.queryByRole("button", { name: "End plan" }),
    ).not.toBeInTheDocument();
  });

  it("TC-TRN-018-30 a patient with a published plan opens the builder without an error and can copy the last plan (the plans answer is { plans: [...] })", async () => {
    request.mockImplementation(
      answers({
        "/api/patients/FX-1/workout-plans": {
          data: {
            plans: [
              {
                id: "WP-0",
                name: "Old",
                status: "Published",
                startDate: "2026-11-01",
                endDate: "2026-11-28",
                weeks: 4,
                trainer: "Rohan",
                publishedOn: "2026-10-30",
                endedOn: null,
              },
            ],
          },
        },
      }),
    );
    show();
    const last = await screen.findByRole("radio", {
      name: "Copy patient's last plan",
    });
    expect(last).toBeEnabled();
  });

  it("TC-TRN-014-09 a plan of another patient shows the not-found text and nothing else", async () => {
    request.mockImplementation(
      answers({
        "/api/trainer/plans/WP-1": { data: published({ patient: "FX-9" }) },
      }),
    );
    show("WP-1");
    expect(
      await screen.findByText("We couldn't find what you were looking for."),
    ).toBeVisible();
    expect(screen.queryByLabelText(/Plan name/)).not.toBeInTheDocument();
  });
});

describe("TRN-013 new exercise from the builder", () => {
  it("TC-TRN-013-08 + New exercise in the picker saves, and the new exercise is added to the day at once", async () => {
    const created = {
      ...lib("Step-ups", "Sets × reps", { sets: 3, reps: 12, weight: null }),
      addedBy: "Rohan Mehta",
    };
    request.mockImplementation(
      answers({
        "/api/masters/exercises": {
          data: { rows: LIBRARY, options: { bodyParts: ["Legs"] } },
        },
        "/api/trainer/exercises/image": { data: { ticket: "T1" } },
        "/api/trainer/exercises": { data: created },
      }),
    );
    navigation.reset("/patients/FX-1/plan");
    renderWithProviders(
      <PlanBuilder
        canAddExercise
        canEnd
        patientId="FX-1"
        planId={null}
        trainerName="Rohan Mehta"
      />,
    );
    await userEvent.click(
      await screen.findByRole("button", { name: /^Mon /i }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "+ Add exercise" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "+ New exercise" }),
    );
    const dlg = (await screen.findAllByRole("dialog")).at(-1) as HTMLElement;
    await userEvent.type(
      within(dlg).getByLabelText("Exercise name"),
      "Step-ups",
    );
    await userEvent.selectOptions(
      within(dlg).getByLabelText("Body part"),
      "Legs",
    );
    await userEvent.selectOptions(
      within(dlg).getByLabelText("Type"),
      "Strength",
    );
    await userEvent.selectOptions(
      within(dlg).getByLabelText("Tracking"),
      "Sets × reps",
    );
    await userEvent.upload(
      within(dlg).getByTestId("exercise-image"),
      new File([new Uint8Array([1])], "a.png"),
    );
    await within(dlg).findByText("a.png is ready.");
    await userEvent.click(within(dlg).getByRole("button", { name: "Save" }));
    expect(
      await screen.findByLabelText(/Step-ups, exercise/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
