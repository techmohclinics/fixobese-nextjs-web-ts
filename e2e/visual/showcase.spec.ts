import { expect, test, type Page } from "@playwright/test";

/** The frozen clock of HRD-005 AC-3. */
const NOW = new Date("2026-12-08T09:15:00.000Z");

async function open(page: Page) {
  await page.clock.install({ time: NOW });
  await page.goto("/components");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("section[id]").first()).toBeVisible();
  // Let late layout (charts, lazy pieces) settle before the first capture.
  await page.waitForTimeout(500);
}

async function sectionIds(page: Page) {
  return page.locator("section[id]").evaluateAll((els) => els.map((e) => e.id));
}

test.describe("TC-HRD-005-02 component showcase sections", () => {
  test("TC-HRD-005-02 every section matches its baseline", async ({
    page,
  }, info) => {
    await open(page);
    const ids = await sectionIds(page);
    expect(ids.length).toBeGreaterThanOrEqual(12);
    for (const id of ids) {
      const section = page.locator(`section[id="${id}"]`);
      await section.scrollIntoViewIfNeeded();
      await expect(section).toHaveScreenshot(
        `showcase-${id}-${info.project.name}.png`,
      );
    }
  });

  test("TC-HRD-005-06 with a dark colour scheme requested the sections look the same as light", async ({
    page,
  }, info) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await open(page);
    for (const id of await sectionIds(page)) {
      const section = page.locator(`section[id="${id}"]`);
      await section.scrollIntoViewIfNeeded();
      // Same file name as the light run: there is no dark theme, so it must match.
      await expect(section).toHaveScreenshot(
        `showcase-${id}-${info.project.name}.png`,
      );
    }
  });
});
