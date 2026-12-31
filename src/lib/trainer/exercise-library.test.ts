import { describe, expect, it } from "vitest";
import {
  checkNewExercise,
  newExerciseBody,
  safeLink,
  targetParts,
  type NewExerciseDraft,
} from "@/lib/trainer/exercise-library";

const draft = (o: Partial<NewExerciseDraft> = {}): NewExerciseDraft => ({
  name: "Goblet Squat",
  bodyPart: "Legs",
  type: "Strength",
  tracking: "Sets × reps + weight",
  sets: "3",
  reps: "12",
  weight: "10",
  hours: "",
  minutes: "",
  ticket: "t1",
  ...o,
});

describe("TRN-012/013 exercise library rules", () => {
  it("TC-TRN-012-02 the default target reads by tracking: sets × reps, with weight, reps only, minutes", () => {
    const e = {
      tracking: "Sets × reps",
      sets: 3,
      reps: 12,
      weight: null,
      duration: null,
    };
    expect(targetParts(e)).toEqual({
      key: "TRAINER_TARGET_SETS_REPS",
      values: { sets: 3, reps: 12 },
    });
    expect(
      targetParts({ ...e, tracking: "Sets × reps + weight", weight: 5 }),
    ).toEqual({
      key: "TRAINER_TARGET_SETS_REPS_WEIGHT",
      values: { sets: 3, reps: 12, weight: 5 },
    });
    expect(targetParts({ ...e, tracking: "Reps only", reps: 15 })?.key).toBe(
      "TRAINER_TARGET_REPS",
    );
    expect(targetParts({ ...e, tracking: "Duration", duration: 30 })).toEqual({
      key: "TRAINER_TARGET_DURATION",
      values: { minutes: 30 },
    });
    expect(
      targetParts({ ...e, tracking: "Duration", duration: null }),
    ).toBeNull();
    expect(targetParts({ ...e, tracking: null })).toBeNull();
  });

  it("TC-TRN-012-05 only an http or https demo link opens; any other text stays plain", () => {
    expect(safeLink("https://video.test/a")).toBe("https://video.test/a");
    expect(safeLink("http://video.test/a")).toBe("http://video.test/a");
    expect(safeLink("javascript:alert(1)")).toBeNull();
    expect(safeLink("data:text/html,x")).toBeNull();
    expect(safeLink("not a url")).toBeNull();
    expect(safeLink(null)).toBeNull();
  });

  it("TC-TRN-013-03 the name is mandatory, at most 60 characters (the ERP's limit), without < or >, and unique ignoring case and spaces", () => {
    const name = (n: string, others: string[] = []) =>
      checkNewExercise(draft({ name: n }), others).name;
    expect(name("")).toBe("required");
    expect(name("   ")).toBe("required");
    expect(name("x".repeat(60))).toBeUndefined();
    expect(name("x".repeat(61))).toBe("length");
    expect(name("A<b")).toBe("invalid");
    expect(name("goblet squat ", ["Goblet Squat"])).toBe("duplicate");
    expect(name("Goblet Squat", ["Plank"])).toBeUndefined();
  });

  it("TC-TRN-013-04 targets: sets 1–10, reps 1–200, weight 0–300 one decimal, duration 1 minute to 5 hours; an image and the three choices are mandatory", () => {
    const bad = (o: Partial<NewExerciseDraft>) =>
      Object.keys(checkNewExercise(draft(o), []));
    expect(bad({})).toEqual([]);
    expect(bad({ sets: "11" })).toEqual(["sets"]);
    expect(bad({ sets: "10" })).toEqual([]);
    expect(bad({ reps: "201" })).toEqual(["reps"]);
    expect(bad({ weight: "300.1" })).toEqual(["weight"]);
    expect(bad({ weight: "300" })).toEqual([]);
    const dur = (hours: string, minutes: string) =>
      bad({
        tracking: "Duration",
        sets: "",
        reps: "",
        weight: "",
        hours,
        minutes,
      });
    expect(dur("5", "1")).toEqual(["duration"]);
    expect(dur("0", "0")).toEqual(["duration"]);
    expect(dur("5", "0")).toEqual([]);
    expect(dur("", "1")).toEqual([]);
    expect(bad({ ticket: "" })).toEqual(["image"]);
    expect(bad({ bodyPart: "", type: "", tracking: "" })).toEqual([
      "bodyPart",
      "type",
      "tracking",
    ]);
  });

  it("TC-TRN-013-05 only the targets the tracking uses are sent, duration in minutes, and the image ticket", () => {
    expect(newExerciseBody(draft({ name: "  Goblet   Squat " }))).toEqual({
      name: "Goblet Squat",
      bodyPart: "Legs",
      type: "Strength",
      tracking: "Sets × reps + weight",
      sets: 3,
      reps: 12,
      weight: 10,
      duration: null,
      tickets: ["t1"],
    });
    expect(newExerciseBody(draft({ tracking: "Reps only" }))).toMatchObject({
      sets: null,
      reps: 12,
      weight: null,
      duration: null,
    });
    expect(
      newExerciseBody(
        draft({ tracking: "Duration", hours: "1", minutes: "15" }),
      ),
    ).toMatchObject({ sets: null, reps: null, weight: null, duration: 75 });
    expect(newExerciseBody(draft({ weight: "12,5" })).weight).toBe(12.5);
  });
});
