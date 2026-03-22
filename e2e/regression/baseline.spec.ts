import { expect, test } from "../fixtures";

const cuid = "MMQHHVX09JJT";
const userUId = "IRAOW2Z2E6WP";
const vendorUId = "GNTM8EMXMA2Z";
const staffUId =
  "9c2ee2e401a07a163cc24a19361eb4cd382dcaf826cb90c7f233c6f2f5e1ab0e";

type PageConfig = {
  name: string;
  url: string;
  /** CSS selectors for regions that change between runs (time, live counts, etc.) */
  masks?: string[];
};

const PAGES: PageConfig[] = [
  {
    name: "dashboard",
    url: "/dashboard",
    masks: [
      // Greeting ("Good morning/afternoon, Wayne!") + date subtitle —
      // both live inside .page-header__title and change with time of day.
      ".page-header__title",
    ],
  },
  { name: "properties-list", url: `/properties/${cuid}/` },
  { name: "leases-list", url: `/leases/${cuid}/` },
  { name: "users-list", url: `/users/${cuid}/staff` },
  { name: "notifications", url: "/notifications" },
  {
    name: "profile",
    url: `/profile/${userUId}`,
    masks: [
      // Conditional badge section — roles/status badges render conditionally
      // and can shift page height by a few pixels between runs.
      ".profile-header__badges",
    ],
  },
  { name: "payments", url: `/payments/${cuid}/` },
  { name: "employee", url: `/users/${cuid}/staff/${staffUId}` },
  { name: "vendors", url: `/users/${cuid}/vendors/${vendorUId}` },
  { name: "client-account", url: `/client/${cuid}/account_settings` },
];

test.describe("Visual Regression Baseline", () => {
  // The custom 'page' fixture in ../fixtures.ts automatically injects
  // sessionStorage (auth-storage) via addInitScript before any page
  // JavaScript runs. No beforeEach needed here.

  for (const { name, url, masks = [] } of PAGES) {
    test(`page: ${name}`, async ({ page }) => {
      await page.goto(url);

      // Wait for ALL #loading overlays to be removed.
      // Some pages (e.g. users-list) render multiple #loading elements —
      // one per table/chart. toHaveCount(0) waits until none remain.
      await expect(page.locator("#loading")).toHaveCount(0, { timeout: 15000 });

      // Wait for the main page content to be visible.
      // All protected pages render a div.page as the top-level content wrapper.
      // This works for every route and is more reliable than networkidle.
      await page
        .locator(".page")
        .first()
        .waitFor({ state: "visible", timeout: 15000 });

      await expect(page).toHaveScreenshot(`${name}.png`, {
        fullPage: true,
        maxDiffPixels: 50,
        animations: "disabled",
        mask: masks.map((selector) => page.locator(selector)),
      });
    });
  }
});
