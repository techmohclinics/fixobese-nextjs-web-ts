import { describe, expect, it } from "vitest";
import {
  fromStored,
  inchesPart,
  toStored,
} from "@/lib/patient/assessment-units";

describe("ADM-021 unit conversion", () => {
  it("TC-ADM-021-02 220.462 lb is 100 kg; kg and cm pass through", () => {
    expect(toStored("220.462", "lb")).toBe(100);
    expect(toStored("72.5", "kg")).toBe(72.5);
    expect(fromStored(100, "lb")).toBe("220.5");
  });
  it("TC-ADM-021-03 5 ft 7 in is 170.2 cm and 33 in is 83.8 cm", () => {
    expect(toStored("5", "ft", "7")).toBe(170.2);
    expect(toStored("33", "in")).toBe(83.8);
    expect(fromStored(170.2, "ft")).toBe("5");
    expect(inchesPart(170.2)).toBe("7");
  });
  it("TC-ADM-021-09 text that is not a number gives NaN", () => {
    expect(toStored("abc", "kg")).toBeNaN();
    expect(toStored("1,5", "kg")).toBeNaN();
    expect(toStored("5", "ft", "x")).toBeNaN();
  });
});
