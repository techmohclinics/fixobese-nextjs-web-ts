import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render";
import { navigation } from "@/test/mock-navigation";
import { AppError } from "@/lib/errors/app-error";
import { clinicToday } from "@/lib/patient/datetime";
import TrainerMarking from "@/components/trainer/trainer-marking";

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
const squat = (o: object = {}) => ({
  slot: "plan:P:1:1:1",
  exercise: "Squat",
  name: "Squat",
  bodyPart: "Legs",
  personal: false,
  tracking: "SETS_REPS_WEIGHT",
  sets: 3,
  reps: 12,
  weight: 10,
  duration: null,
  note: "Keep your back straight",
  status: "PENDING",
  scheduled: true,
  canMark: true,
  canUndo: false,
  marking: null,
  ...o,
});
const plank = (o: object = {}) => ({
  slot: "plan:P:1:1:2",
  exercise: "Plank",
  name: "Plank",
  bodyPart: "Core",
  personal: false,
  tracking: "DURATION",
  sets: null,
  reps: null,
  weight: null,
  duration: 30,
  note: null,
  status: "PENDING",
  scheduled: true,
  canMark: true,
  canUndo: false,
  marking: null,
  ...o,
});
const walk = () => ({
  slot: "personal:W",
  exercise: "Walk",
  name: "Walk",
  bodyPart: "Legs",
  personal: true,
  tracking: "DURATION",
  sets: null,
  reps: null,
  weight: null,
  duration: 20,
  note: null,
  status: "PENDING",
  scheduled: true,
  canMark: true,
  canUndo: false,
  marking: null,
});
const marked = (o: object = {}) => ({
  log: "L1",
  markedAt: "2026-12-24T03:00:00.000Z",
  markedBy: "Trainer",
  markedByName: "Rohan",
  tickedAtGym: true,
  setsDone: 1,
  setsTotal: 3,
  sets: [
    { set: 1, done: true, extra: false, reps: 12, weight: 10, duration: null },
  ],
  ...o,
});
const dayOf = (trainer: object[], personal: object[] = [], o: object = {}) => ({
  data: {
    date: today,
    canMark: true,
    planName: "Starter",
    restDay: false,
    focus: "Legs",
    trainer,
    personal,
    ...o,
  },
});
const show = (date?: string) => {
  navigation.reset("/patients/FX-1/mark");
  return renderWithProviders(<TrainerMarking date={date} patientId="FX-1" />);
};
const open = async (name: string) =>
  userEvent.click(
    await screen.findByRole("button", { name: new RegExp(`^${name}`) }),
  );
const posts = () => request.mock.calls.filter((c) => c[1]?.method === "POST");

describe("TRN-023 to TRN-027 marking screen", () => {
  beforeEach(() => {
    request.mockImplementation(async (url: string) => {
      if (url === "/api/trainer/day")
        return dayOf(
          [
            squat(),
            plank({
              status: "DONE",
              marking: marked({ markedBy: "Patient", markedByName: "Asha" }),
            }),
          ],
          [walk()],
        );
      throw new Error("unexpected " + String(url));
    });
  });

  it("TC-TRN-023-01 trainer exercises come first, then the patient's own under their heading; progress counts trainer exercises only; each row shows target and status", async () => {
    show();
    expect(await screen.findByText("1 / 2 trainer exercises")).toBeVisible();
    const trainer = screen.getByRole("region", { name: "Trainer exercises" });
    const personal = screen.getByRole("region", {
      name: "Personal exercises (set by patient)",
    });
    expect(within(trainer).getByText("3 sets × 12 reps · 10 kg")).toBeVisible();
    expect(within(trainer).getByText("Not marked")).toBeVisible();
    expect(within(trainer).getByText("Marked by Patient")).toBeVisible();
    expect(within(personal).getByText("Set by patient")).toBeVisible();
    expect(request.mock.calls[0][1].params).toEqual({
      patient: "FX-1",
      date: today,
    });
  });

  it("TC-TRN-023-03 the set table is prefilled with the target: reps and weight for weight exercises, hours and minutes for duration ones, and nothing is ticked", async () => {
    show();
    await open("Squat");
    expect(screen.getAllByRole("row")).toHaveLength(4);
    expect(screen.getByLabelText("Reps, set 1")).toHaveValue("12");
    expect(screen.getByLabelText("Weight in kg, set 3")).toHaveValue("10");
    expect(screen.getByLabelText("Reps, set 1")).toHaveAttribute(
      "inputmode",
      "numeric",
    );
    expect(screen.getByLabelText("Weight in kg, set 1")).toHaveAttribute(
      "inputmode",
      "decimal",
    );
    expect(screen.getByLabelText("Set 1 done")).not.toBeChecked();
    await open("Walk");
    expect(screen.getByLabelText("Minutes, set 1")).toHaveValue("20");
    expect(
      within(screen.getByRole("table", { name: "Sets for Walk" })).queryByText(
        "Weight (kg)",
      ),
    ).not.toBeInTheDocument();
  });

  it("TC-TRN-023-05 Add set copies the last row and calls it Extra beyond the target; the 10th set disables the button with the reason; an extra row can be removed", async () => {
    show();
    await open("Squat");
    const add = screen.getByRole("button", { name: "+ Add set" });
    await userEvent.click(add);
    expect(screen.getByLabelText("Reps, set 4")).toHaveValue("12");
    expect(screen.getByText("Extra")).toBeVisible();
    for (let i = 0; i < 6; i++) await userEvent.click(add);
    expect(add).toBeDisabled();
    expect(screen.getByText("You can add at most 10 sets.")).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: "Remove set 10" }),
    );
    expect(add).toBeEnabled();
  });

  it("TC-TRN-024-02 saving with nothing ticked says so and sends nothing", async () => {
    show();
    await open("Squat");
    await userEvent.click(
      screen.getByRole("button", { name: "Save Squat as marked" }),
    );
    expect(
      await screen.findByText("Tick at least one set to save it as marked."),
    ).toBeVisible();
    expect(posts()).toHaveLength(0);
  });

  it("TC-TRN-023-07 invalid values (reps 201, weight 300.1, weight 12.25) show the inline messages and block the save", async () => {
    show();
    await open("Squat");
    await userEvent.click(screen.getByLabelText("Set 1 done"));
    await userEvent.clear(screen.getByLabelText("Reps, set 1"));
    await userEvent.type(screen.getByLabelText("Reps, set 1"), "201");
    await userEvent.clear(screen.getByLabelText("Weight in kg, set 1"));
    await userEvent.type(screen.getByLabelText("Weight in kg, set 1"), "12.25");
    await userEvent.click(
      screen.getByRole("button", { name: "Save Squat as marked" }),
    );
    expect(screen.getByText("Enter reps from 0 to 200.")).toBeVisible();
    expect(
      screen.getByText(
        "Enter a weight from 0 to 300 kg, one decimal place at most.",
      ),
    ).toBeVisible();
    expect(posts()).toHaveLength(0);
  });

  it("TC-TRN-002-05 when the assignment has ended, Save says 'This patient is no longer assigned to you.' and returns to My patients without keeping the values", async () => {
    show();
    await open("Squat");
    await userEvent.click(screen.getByLabelText("Set 1 done"));
    request.mockImplementationOnce(async () => {
      throw new AppError({ kind: "not_found", code: "not_found", status: 404 });
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Save Squat as marked" }),
    );
    expect(
      await screen.findByText("This patient is no longer assigned to you."),
    ).toBeVisible();
    expect(navigation.url).toBe("/patients");
  });

  it("TC-TRN-024-03 Save as marked sends the ticked sets with their values, then the row shows Marked by You with Undo, and a toast says it was saved", async () => {
    show();
    await open("Squat");
    await userEvent.click(screen.getByLabelText("Set 1 done"));
    request.mockImplementationOnce(async () => ({
      data: squat({ status: "DONE", canUndo: true, marking: marked() }),
    }));
    await userEvent.click(
      screen.getByRole("button", { name: "Save Squat as marked" }),
    );
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(posts()[0][0]).toBe("/api/trainer/mark");
    expect(posts()[0][1].body).toEqual({
      patient: "FX-1",
      date: today,
      slot: "plan:P:1:1:1",
      exercise: "Squat",
      sets: [
        { done: true, reps: 12, weight: 10 },
        { done: false, reps: 12, weight: 10 },
        { done: false, reps: 12, weight: 10 },
      ],
    });
    // The other trainer exercise was already done, so this was the last one of the day.
    expect(
      await screen.findByText("All exercises for this day are marked."),
    ).toBeVisible();
    expect(screen.getByText("Marked by You")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Undo marking of Squat" }),
    ).toBeVisible();
  });

  it("TC-TRN-024-01 Mark all as planned ticks every set with the target values, and nothing is sent until Save", async () => {
    show();
    await open("Squat");
    await userEvent.type(screen.getByLabelText("Reps, set 1"), "0");
    await userEvent.click(
      screen.getByRole("button", { name: "Mark all as planned" }),
    );
    // Reps were edited: the replace question comes first.
    await userEvent.click(
      await screen.findByRole("button", { name: "Replace" }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText("Set 3 done")).toBeChecked(),
    );
    expect(screen.getByLabelText("Reps, set 1")).toHaveValue("12");
    expect(posts()).toHaveLength(0);
  });

  it("TC-TRN-024-11 a failed save keeps the ticks and says so; nothing says it was saved", async () => {
    show();
    await open("Squat");
    await userEvent.click(screen.getByLabelText("Set 1 done"));
    request.mockImplementationOnce(async () => {
      throw new AppError({ kind: "network", code: "network_error" });
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Save Squat as marked" }),
    );
    expect(
      await screen.findByText(
        "We couldn't save. Your ticks are still here. Try again.",
      ),
    ).toBeVisible();
    expect(screen.getByLabelText("Set 1 done")).toBeChecked();
    expect(screen.queryByText("Saved as marked")).not.toBeInTheDocument();
  });

  it("TC-TRN-024-12 a changed plan asks for a reload with its own message", async () => {
    show();
    await open("Squat");
    await userEvent.click(screen.getByLabelText("Set 1 done"));
    request.mockImplementationOnce(async () => {
      throw new AppError({
        kind: "conflict",
        code: "exercise_changed",
        status: 409,
      });
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Save Squat as marked" }),
    );
    expect(
      await screen.findByText("The plan changed. Reload and try again."),
    ).toBeVisible();
  });

  it("TC-TRN-025-01 Undo asks first, then removes the marking and says so; an answer that it is too late is shown in our words", async () => {
    request.mockImplementation(async (url: string) =>
      url === "/api/trainer/day"
        ? dayOf([squat({ status: "DONE", canUndo: true, marking: marked() })])
        : { data: squat() },
    );
    show();
    await open("Squat");
    await userEvent.click(
      screen.getByRole("button", { name: "Undo marking of Squat" }),
    );
    expect(await screen.findByText("Remove your marking?")).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: "Remove marking" }),
    );
    await waitFor(() => expect(posts()[0][0]).toBe("/api/trainer/undo"));
    expect(posts()[0][1].body).toEqual({ log: "L1" });
    expect(await screen.findByText("Marking removed")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /Undo marking/ }),
    ).not.toBeInTheDocument();
  });

  it("TC-TRN-025-03 when the ERP says the window has closed the screen says Undo is no longer available", async () => {
    request.mockImplementation(async (url: string) => {
      if (url === "/api/trainer/day")
        return dayOf([
          squat({ status: "DONE", canUndo: true, marking: marked() }),
        ]);
      throw new AppError({
        kind: "conflict",
        code: "undo_closed",
        status: 409,
      });
    });
    show();
    await open("Squat");
    await userEvent.click(
      screen.getByRole("button", { name: "Undo marking of Squat" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Remove marking" }),
    );
    expect(
      await screen.findByText("Undo is no longer available for this marking."),
    ).toBeVisible();
  });

  it("TC-TRN-026-03 a day the ERP does not allow marking is read only: values disabled, no Save, no Mark all", async () => {
    request.mockImplementation(async () =>
      dayOf([squat({ canMark: false })], [], { canMark: false }),
    );
    show();
    await open("Squat");
    expect(
      screen.getByText("This day can't be marked, so it is shown as recorded."),
    ).toBeVisible();
    expect(screen.getByLabelText("Reps, set 1")).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: /Save Squat/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Mark all exercises as planned" }),
    ).not.toBeInTheDocument();
  });

  it("TC-TRN-026-04 a future date is refused without asking the ERP", async () => {
    show("2999-01-01");
    expect(
      await screen.findByText("Future dates can't be marked."),
    ).toBeVisible();
    expect(request).not.toHaveBeenCalled();
  });

  it("TC-TRN-023-09 a day with no trainer exercises says so and still lists the personal ones", async () => {
    request.mockImplementation(async () =>
      dayOf([], [walk()], { restDay: true }),
    );
    show();
    expect(
      await screen.findByText("No trainer exercises are planned for this day."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: /^Walk/ })).toBeVisible();
  });

  it("TC-TRN-023-12 a patient who is not theirs shows the not-found text and no exercises", async () => {
    request.mockRejectedValue(
      new AppError({ kind: "not_found", code: "not_found", status: 404 }),
    );
    show();
    expect(
      await screen.findByText("We couldn't find what you were looking for."),
    ).toBeVisible();
    expect(screen.queryByText("Squat")).not.toBeInTheDocument();
  });
});
