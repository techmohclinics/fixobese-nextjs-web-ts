import { defineConfig, devices } from "@playwright/test";

/**
 * Visual regression (HRD-005): `npm run test:visual`. Light mode only, fixed viewports, fixed
 * clock, animations off. Uses the project's own dev server (port 3111) when it is already running.
 * Update baselines only in a reviewed PR: `npm run test:visual -- --update-snapshots`.
 * Baselines are per operating system (Playwright adds the platform to the file name); the ones
 * CI compares against must be created on CI.
 */
const PORT = process.env.VISUAL_PORT ?? "3111";
export default defineConfig({
  testDir: "./e2e/visual",
  snapshotPathTemplate: "{testDir}/__screenshots__/{platform}/{arg}{ext}",
  timeout: 60_000,
  retries: 0,
  workers: 1,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report" }],
  ],
  expect: {
    toHaveScreenshot: {
      // At most 0.1% of the pixels may differ (HRD-005 AC-5).
      maxDiffPixelRatio: 0.001,
      animations: "disabled",
      caret: "hide",
    },
  },
  use: {
    baseURL: `http://localhost:${PORT}`,
    colorScheme: "light",
    locale: "en-IN",
    timezoneId: "Asia/Kolkata",
    reducedMotion: "reduce",
  },
  projects: [
    {
      name: "desktop-1440",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "phone-390",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}/components`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
