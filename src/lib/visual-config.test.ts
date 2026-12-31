import { describe, expect, it } from "vitest";
import config from "../../playwright.visual.config";

describe("HRD-005 visual regression settings", () => {
  it("TC-HRD-005-05 the diff limit is at most 0.1% of pixels and animations are off", () => {
    const shot = config.expect?.toHaveScreenshot;
    expect(shot?.maxDiffPixelRatio).toBeLessThanOrEqual(0.001);
    expect(shot?.animations).toBe("disabled");
  });

  it("TC-HRD-005-02 runs at the desktop and phone widths, in light mode, one worker", () => {
    expect(config.projects?.map((p) => p.use?.viewport?.width)).toEqual([
      1440, 390,
    ]);
    expect(config.use?.colorScheme).toBe("light");
    expect(config.workers).toBe(1);
  });
});
