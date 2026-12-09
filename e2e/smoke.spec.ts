import { expect, test } from "@playwright/test";

test("TC-FND-019-E2E-01 sign-in page renders", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("form")).toBeVisible();
});
