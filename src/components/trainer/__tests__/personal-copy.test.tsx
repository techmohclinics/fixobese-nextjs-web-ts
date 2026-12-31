import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { clinicToday } from "@/lib/patient/datetime";
import { addDays } from "@/lib/trainer/marking-rules";
import PersonalCopyDialog from "@/components/trainer/personal-copy-dialog";
import PlanBuilder from "@/components/trainer/plan-builder";
import PlanPanel from "@/components/patient/plan-panel";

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
const summary = (o: object = {}) => ({
  id: "WP-1",
  name: "Starter",
  status: "Draft",
  startDate: start,
  endDate: addDays(start, 6),
  weeks: 1,
  ...o,
});
const plan = (o: object = {}) => ({
  id: "WP-1",
  patient: "FX-1",
  name: "Starter",
  status: "Draft",
  startDate: start,
  endDate: addDays(start, 6),
  weeks: 1,
  modified: "m1",
  trainerName: "Rohan",
  editedBy: null,
  editedByAdmin: false,
  canEditFrom: null,
  canEnd: false,
  canExtend: false,
  endedOn: null,
  days: [1, 2, 3, 4, 5, 6, 7].map((day) => ({
    week: 1,
    day,
    date: addDays(start, day - 1),
    weekday: "Mon",
    rest: day === 2,
    focus: day === 2 ? null : "Legs",
    exercises:
      day === 3
        ? Array.from({ length: 15 }, (_, i) => ({
            row: `r${i}`,
            exercise: `E${i}`,
            name: `E${i}`,
            bodyPart: null,
            tracking: "REPS_ONLY",
            sets: null,
            reps: 10,
            weight: null,
            duration: null,
            note: null,
          }))
        : [],
  })),
  ...o,
});

describe("TRN-010 Copy into plan", () => {
  it("TC-TRN-010-02 the dialog disables rest days, past days and days holding 15 exercises with the reason, and opens the builder with the exercise and the chosen day", async () => {
    request.mockImplementation(async () => ({ data: plan() }));
    navigation.reset("/patients/FX-1");
    renderWithProviders(
      <PersonalCopyDialog
        exercise="Brisk walk"
        exerciseId="PE-1"
        onClose={() => {}}
        patientId="FX-1"
        plans={[summary() as never]}
      />,
    );
    const day = await screen.findByLabelText("Day");
    const options = within(day).getAllByRole("option");
    expect(options[1]).toBeDisabled();
    expect(options[1].textContent).toContain("rest day");
    expect(options[2]).toBeDisabled();
    expect(options[2].textContent).toContain("already has 15 exercises");
    expect(options[0]).not.toBeDisabled();
    await userEvent.selectOptions(day, "4");
    await userEvent.click(screen.getByRole("button", { name: "Copy" }));
    expect(navigation.url).toBe(
      "/patients/FX-1/plan?plan=WP-1&copy=PE-1&week=1&day=4",
    );
  });

  it("TC-TRN-010-03 on a published plan the days before the editable date are disabled as past days", async () => {
    request.mockImplementation(async () => ({
      data: plan({
        status: "Published",
        startDate: addDays(today, -2),
        canEditFrom: today,
        days: plan().days.map((d) => ({
          ...d,
          date: addDays(addDays(today, -2), d.day - 1),
        })),
      }),
    }));
    renderWithProviders(
      <PersonalCopyDialog
        exercise="Brisk walk"
        exerciseId="PE-1"
        onClose={() => {}}
        patientId="FX-1"
        plans={[
          summary({
            status: "Published",
            startDate: addDays(today, -2),
            endDate: addDays(today, 4),
          }) as never,
        ]}
      />,
    );
    const day = await screen.findByLabelText("Day");
    const options = within(day).getAllByRole("option");
    expect(options[0].textContent).toContain("past day");
    expect(options[1].textContent).toContain("past day");
    expect(options[2].textContent).toContain("already has 15 exercises");
  });

  it("TC-TRN-010-04 with no open or running plan, the action opens Create plan with the exercise queued", async () => {
    navigation.reset("/patients/FX-1");
    renderWithProviders(
      <PersonalCopyDialog
        exercise="Brisk walk"
        exerciseId="PE-1"
        onClose={() => {}}
        patientId="FX-1"
        plans={[
          summary({
            status: "Published",
            endDate: addDays(today, -1),
          }) as never,
        ]}
      />,
    );
    expect(await screen.findByText(/no open or running plan/)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Create plan" }));
    expect(navigation.url).toBe("/patients/FX-1/plan?copy=PE-1");
  });
});

describe("TRN-010 the builder takes the copied exercise", () => {
  const personal = (o: object = {}) => ({
    enabled: true,
    removed: [],
    exercises: [
      {
        id: "PE-1",
        name: "Squat",
        bodyPart: "Legs",
        sets: 4,
        reps: 250,
        weight: 20,
        duration: null,
        note: "n".repeat(320),
        days: [1],
        dayNames: ["Monday"],
        addedOn: "",
        changedOn: "",
      },
    ],
    ...o,
  });
  const lib = [
    {
      id: "Squat",
      name: "Squat",
      bodyPart: "Legs",
      type: "Strength",
      tracking: "Sets × reps + weight",
      sets: 3,
      reps: 12,
      weight: 10,
      duration: null,
      active: true,
    },
  ];
  const serve =
    (library = lib, personalPlan = personal()) =>
    async (url: string) => {
      if (url === "/api/masters/exercises")
        return { data: { rows: library, options: { bodyParts: ["Legs"] } } };
      if (url === "/api/masters/workout-focuses")
        return {
          data: {
            rows: [{ id: "Legs", name: "Legs", order: 1, active: true }],
          },
        };
      if (url === "/api/patients/FX-1")
        return { data: { header: { name: "Anita Rao" } } };
      if (url === "/api/trainer/plans/WP-1")
        return { data: plan({ days: [] }) };
      if (url === "/api/patients/FX-1/personal-plan")
        return { data: personalPlan };
      throw new Error("unexpected " + url);
    };
  const show = () => {
    navigation.reset("/patients/FX-1/plan?plan=WP-1&copy=PE-1&week=1&day=4");
    return renderWithProviders(
      <PlanBuilder canEnd patientId="FX-1" planId="WP-1" />,
    );
  };

  it("TC-TRN-010-05 the row arrives on the chosen day with the library's tracking, sets, reps kept within 1 to 200, the weight and the note cut to 300 characters, as an unsaved change", async () => {
    request.mockImplementation(serve());
    show();
    expect(await screen.findByText(/Squat added to week 1/)).toBeVisible();
    expect(await screen.findByText(/shortened/)).toBeVisible();
    expect(screen.getByLabelText("Sets")).toHaveValue("4");
    expect(screen.getByLabelText("Reps")).toHaveValue("200");
    expect(screen.getByLabelText("Weight (kg)")).toHaveValue("20");
    expect(
      (screen.getByLabelText(/Note/) as HTMLTextAreaElement).value,
    ).toHaveLength(300);
    expect(
      request.mock.calls.filter((c) => c[1]?.method === "POST"),
    ).toHaveLength(0);
  });

  it("TC-TRN-010-06 an exercise that is no longer active in the library is refused with a message and nothing is added", async () => {
    request.mockImplementation(serve([{ ...lib[0], active: false }]));
    show();
    expect(
      await screen.findByText(
        "Squat is no longer in the exercise library, so it can't be added to the plan.",
      ),
    ).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByLabelText("Sets")).not.toBeInTheDocument(),
    );
  });
});

describe("TRN-010 the Personal plan list", () => {
  const item = (id: string, name: string, o: object = {}) => ({
    id,
    exercise: name,
    exercise_name: name,
    body_part: "Legs",
    days: [1, 3],
    day_names: ["Monday", "Wednesday"],
    sets: null,
    reps: null,
    weight: null,
    duration: 30,
    note: null,
    added_on: "2026-12-01T00:00:00.000Z",
    changed_on: "2026-12-01T00:00:00.000Z",
    ...o,
  });
  it("TC-TRN-010-01 each of the patient's exercises has Copy into plan with the trainer's handler, none for removed ones, and nothing to edit or delete", async () => {
    request.mockImplementation(async () => ({
      data: {
        enabled: true,
        patient: "FX-1",
        exercises: [
          {
            ...item("PE-1", "Brisk walk"),
            name: "Brisk walk",
            bodyPart: "Legs",
            dayNames: ["Monday"],
            addedOn: "2026-12-01",
            changedOn: "2026-12-01",
          },
        ],
        removed: [
          {
            ...item("PE-2", "Old row"),
            name: "Old row",
            bodyPart: null,
            dayNames: ["Monday"],
            addedOn: "2026-12-01",
            changedOn: "2026-12-01",
            removedOn: "2026-12-05",
          },
        ],
      },
    }));
    const copy = vi.fn();
    renderWithProviders(
      <PlanPanel fixedView="personal" onCopyIntoPlan={copy} patientId="FX-1" />,
    );
    await userEvent.click(
      await screen.findByRole("button", {
        name: "Copy Brisk walk into the plan",
      }),
    );
    expect(copy).toHaveBeenCalledWith(expect.objectContaining({ id: "PE-1" }));
    expect(
      screen.getAllByRole("button", { name: /Copy .* into the plan/ }),
    ).toHaveLength(1);
    expect(
      screen.queryByRole("button", { name: /edit|delete|remove/i }),
    ).not.toBeInTheDocument();
  });
});
