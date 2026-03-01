import { expect, test } from "../fixtures";

const cuid = "MMQHHVX09JJT";
const userUId = "IRAOW2Z2E6WP";

const PAGES: [string, string][] = [
  ["dashboard", "/dashboard"],
  ["properties-list", `/properties/${cuid}/`],
  ["leases-list", `/leases/${cuid}/`],
  ["users-list", `/users/${cuid}/staff`],
  ["notifications", "/notifications"],
  ["profile", `/profile/${userUId}`],
  ["client-account", `/client/${cuid}/account_settings`],
];

test.describe("Visual Regression Baseline", () => {
  // The custom 'page' fixture in ../fixtures.ts automatically injects
  // sessionStorage (auth-storage) via addInitScript before any page
  // JavaScript runs. No beforeEach needed here.

  for (const [name, url] of PAGES) {
    test(`page: ${name}`, async ({ page }) => {
      await page.goto(url);

      // Wait for ALL #loading overlays to be removed.
      // Some pages (e.g. users-list) render multiple #loading elements —
      // one per table/chart. toHaveCount(0) waits until none remain.
      await expect(page.locator("#loading")).toHaveCount(0, { timeout: 15000 });

      // Wait for the main page content to be visible.
      // All protected pages render a div.page as the top-level content wrapper.
      // This works for every route and is more reliable than networkidle.
      await page.locator(".page").first().waitFor({ state: "visible", timeout: 15000 });

      await expect(page).toHaveScreenshot(`${name}.png`, {
        fullPage: true,
        maxDiffPixels: 50,
        animations: "disabled",
      });
    });
  }
});
