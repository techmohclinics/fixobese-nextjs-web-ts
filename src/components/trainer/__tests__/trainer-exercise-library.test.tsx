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
import { AppError } from "@/lib/errors/app-error";
import TrainerExerciseLibrary from "@/components/trainer/trainer-exercise-library";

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

const ex = (name: string, o: object = {}) => ({
  id: name,
  modified: "m",
  updated: "u",
  name,
  bodyPart: "Legs",
  type: "Strength",
  tracking: "Sets × reps",
  sets: 3,
  reps: 12,
  weight: null,
  duration: null,
  equipment: "Dumbbell",
  description: "Keep your back straight.",
  video: "https://video.test/a",
  shown: false,
  active: true,
  addedBy: "Super-admin",
  image: null,
  ...o,
});
const ROWS = [
  ex("Goblet Squat"),
  ex("Wall Sit", {
    tracking: "Duration",
    sets: null,
    reps: null,
    duration: 30,
    video: "javascript:alert(1)",
    shown: true,
  }),
  ex("Old Lunge", { active: false }),
];
const answer =
  (rows = ROWS, extra: Record<string, unknown> = {}) =>
  async (
    url: string,
    opts?: { params?: Record<string, string>; method?: string },
  ) => {
    if (url in extra) {
      const v = extra[url];
      return typeof v === "function" ? v(opts) : v;
    }
    if (url === "/api/masters/exercises") {
      const q = opts?.params?.search?.toLowerCase();
      return {
        data: {
          rows: q ? rows.filter((r) => r.name.toLowerCase().includes(q)) : rows,
          options: { bodyParts: ["Arms", "Legs"] },
        },
      };
    }
    throw new Error("unexpected " + url);
  };
const show = (canAdd = true) =>
  renderWithProviders(
    <TrainerExerciseLibrary canAdd={canAdd} trainerName="Rohan Mehta" />,
  );

describe("TRN-012 exercise library", () => {
  it("TC-TRN-012-01 the table has the eight columns; inactive exercises are hidden until Include inactive is on, then carry the Inactive badge; no edit controls", async () => {
    request.mockImplementation(answer());
    show();
    const table = await screen.findByRole("table");
    for (const c of [
      "Exercise",
      "Body part",
      "Type",
      "Tracking",
      "Default target",
      "Equipment",
      "Shown to patients",
      "Added by",
    ])
      expect(
        within(table).getByRole("columnheader", { name: c }),
      ).toBeVisible();
    expect(within(table).getByText("3 sets × 12 reps")).toBeVisible();
    expect(within(table).getByText("30 min")).toBeVisible();
    expect(within(table).queryByText("Old Lunge")).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("switch", { name: "Include inactive" }),
    );
    expect(within(table).getByText("Old Lunge")).toBeVisible();
    expect(within(table).getByText("Inactive")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /edit|deactivate|delete/i }),
    ).not.toBeInTheDocument();
  });

  it("TC-TRN-012-03 search is sent to the ERP after a pause; no match says so; Clear filters restores", async () => {
    request.mockImplementation(answer());
    show();
    await screen.findByRole("table");
    await userEvent.type(
      screen.getByRole("textbox", { name: "Search exercises by name" }),
      "zzz",
    );
    expect(
      await screen.findByText("No exercises match your search."),
    ).toBeVisible();
    expect(request.mock.calls.some((c) => c[1]?.params?.search === "zzz")).toBe(
      true,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Clear filters" }),
    );
    expect(await screen.findByRole("table")).toBeVisible();
  });

  it("TC-TRN-012-04 the body part, type and tracking filters go to the ERP with the ERP's names", async () => {
    request.mockImplementation(answer());
    show();
    await screen.findByRole("table");
    await userEvent.selectOptions(screen.getByLabelText("Body part"), "Legs");
    await userEvent.selectOptions(
      screen.getByLabelText("Tracking"),
      "Duration",
    );
    await waitFor(() =>
      expect(
        request.mock.calls.some(
          (c) =>
            c[1]?.params?.bodyPart === "Legs" &&
            c[1]?.params?.tracking === "Duration",
        ),
      ).toBe(true),
    );
  });

  it("TC-TRN-012-05 View shows the details; a demo link opens in a new tab with rel only for https, any other scheme is plain text", async () => {
    request.mockImplementation(answer());
    show();
    await screen.findByRole("table");
    await userEvent.click(
      screen.getAllByRole("button", { name: "View Goblet Squat" })[0],
    );
    const link = await screen.findByRole("link", { name: "Watch demo" });
    expect(link).toHaveAttribute("href", "https://video.test/a");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText("Keep your back straight.")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        screen.queryByRole("link", { name: "Watch demo" }),
      ).not.toBeInTheDocument(),
    );
    await userEvent.click(
      screen.getAllByRole("button", { name: "View Wall Sit" })[0],
    );
    expect(await screen.findByText("javascript:alert(1)")).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "Watch demo" }),
    ).not.toBeInTheDocument();
  });

  it("TC-TRN-012-08 an empty library says so, and a failed load offers Try again", async () => {
    request.mockImplementation(answer([]));
    show();
    expect(
      await screen.findByText("No exercises in the library yet."),
    ).toBeVisible();
    cleanup();
    request.mockRejectedValue(
      new AppError({ kind: "server", code: "x", status: 500 }),
    );
    show();
    expect(
      await screen.findByText("We couldn't load the exercise library."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
  });
});

describe("TRN-013 new exercise", () => {
  const png = () =>
    new File([new Uint8Array([1])], "squat.png", { type: "image/png" });
  const open = async (extra: Record<string, unknown> = {}) => {
    request.mockImplementation(answer(ROWS, extra));
    show();
    await screen.findByRole("table");
    await userEvent.click(
      screen.getByRole("button", { name: "+ New exercise" }),
    );
    return screen.findByRole("dialog");
  };
  const fill = async (dlg: HTMLElement, name = "Step-ups") => {
    await userEvent.type(within(dlg).getByLabelText("Exercise name"), name);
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
    await userEvent.type(within(dlg).getByLabelText("Sets"), "3");
    await userEvent.type(within(dlg).getByLabelText("Reps"), "12");
  };

  it("TC-TRN-013-00 the button is absent without exercise.add", async () => {
    request.mockImplementation(answer());
    show(false);
    await screen.findByRole("table");
    expect(
      screen.queryByRole("button", { name: "+ New exercise" }),
    ).not.toBeInTheDocument();
  });

  it("TC-TRN-013-01 a valid form uploads the image, saves in the portal's names with the ticket, and the success toast follows the ERP's answer", async () => {
    const saved = vi.fn(async () => ({ data: ex("Step-ups") }));
    const dlg = await open({
      "/api/trainer/exercises/image": { data: { ticket: "TICKET-1" } },
      "/api/trainer/exercises": saved,
    });
    expect(
      within(dlg).getByText(/saved as added by Rohan Mehta/),
    ).toBeVisible();
    await fill(dlg);
    await userEvent.upload(within(dlg).getByTestId("exercise-image"), png());
    expect(await within(dlg).findByText("squat.png is ready.")).toBeVisible();
    await userEvent.click(within(dlg).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
    expect((saved.mock.calls[0] as unknown[])[0]).toMatchObject({
      method: "POST",
      body: {
        name: "Step-ups",
        bodyPart: "Legs",
        type: "Strength",
        tracking: "Sets × reps",
        sets: 3,
        reps: 12,
        weight: null,
        tickets: ["TICKET-1"],
      },
    });
    expect(await screen.findByText("Exercise added")).toBeVisible();
  });

  it("TC-TRN-013-02 a name already in the library (ignoring case and spaces) is refused before anything is sent", async () => {
    const saved = vi.fn();
    const dlg = await open({
      "/api/trainer/exercises": saved,
      "/api/trainer/exercises/image": { data: { ticket: "T" } },
    });
    await fill(dlg, "goblet squat ");
    await userEvent.upload(within(dlg).getByTestId("exercise-image"), png());
    await within(dlg).findByText("squat.png is ready.");
    await userEvent.click(within(dlg).getByRole("button", { name: "Save" }));
    expect(
      await within(dlg).findByText(
        "An exercise with this name already exists.",
      ),
    ).toBeVisible();
    expect(saved).not.toHaveBeenCalled();
  });

  it("TC-TRN-013-04 an image is mandatory; a wrong type or an over-size file is refused without an upload; targets out of range show the builder's messages", async () => {
    const image = vi.fn();
    const dlg = await open({ "/api/trainer/exercises/image": image });
    await fill(dlg);
    await userEvent.clear(within(dlg).getByLabelText("Sets"));
    await userEvent.type(within(dlg).getByLabelText("Sets"), "11");
    await userEvent.click(within(dlg).getByRole("button", { name: "Save" }));
    expect(
      await within(dlg).findByText("Add an image of the exercise."),
    ).toBeVisible();
    expect(within(dlg).getByText("Enter sets from 1 to 10.")).toBeVisible();
    const input = within(dlg).getByTestId("exercise-image");
    fireEvent.change(input, {
      target: { files: [new File([new Uint8Array([1])], "a.heic")] },
    });
    expect(
      await within(dlg).findByText("Use a JPG, PNG, GIF or WebP image."),
    ).toBeVisible();
    const big = new File([new Uint8Array([1])], "big.png");
    Object.defineProperty(big, "size", { value: 10 * 1024 * 1024 + 1 });
    fireEvent.change(input, { target: { files: [big] } });
    expect(
      await within(dlg).findByText("The image can be at most 10 MB."),
    ).toBeVisible();
    expect(image).not.toHaveBeenCalled();
  });

  it("TC-TRN-013-11 a failed save keeps what was typed and shows the portal's own sentence, never the ERP's text", async () => {
    const dlg = await open({
      "/api/trainer/exercises/image": { data: { ticket: "T" } },
      "/api/trainer/exercises": async () => {
        throw new AppError({
          kind: "server",
          code: "internal_error",
          status: 500,
        });
      },
    });
    await fill(dlg);
    await userEvent.upload(within(dlg).getByTestId("exercise-image"), png());
    await within(dlg).findByText("squat.png is ready.");
    await userEvent.click(within(dlg).getByRole("button", { name: "Save" }));
    expect(
      await within(dlg).findByText(
        "We couldn't save this exercise. Try again.",
      ),
    ).toBeVisible();
    expect(screen.queryByText("Raw ERP text")).not.toBeInTheDocument();
    expect(within(dlg).getByLabelText("Exercise name")).toHaveValue("Step-ups");
  });

  it("TC-TRN-013-12 when the ERP names the exercise field after a retry, it reads as the name being taken", async () => {
    const dlg = await open({
      "/api/trainer/exercises/image": { data: { ticket: "T" } },
      "/api/trainer/exercises": async () => {
        throw new AppError({
          kind: "validation",
          code: "validation_error",
          status: 422,
          details: {
            fields: { exercise: "A record with this name already exists." },
          },
        });
      },
    });
    await fill(dlg);
    await userEvent.upload(within(dlg).getByTestId("exercise-image"), png());
    await within(dlg).findByText("squat.png is ready.");
    await userEvent.click(within(dlg).getByRole("button", { name: "Save" }));
    expect(
      await within(dlg).findByText(
        "An exercise with this name already exists.",
      ),
    ).toBeVisible();
  });
});
