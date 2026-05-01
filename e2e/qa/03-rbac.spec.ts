/**
 * QA Section 3 — Role-Based Access Control
 *
 * Tests run as the default SUPER_ADMIN session (wayne@example.com).
 * Verifies nav item visibility, permission gates, and page access.
 *
 * QA items covered: 3.1.x, 3.2.x, 3.3.x
 */
import { test, expect } from "../fixtures";
import { T, gotoAndWait } from "./helpers";

// ---------------------------------------------------------------------------
// 3.1 — Navigation visibility for SUPER_ADMIN
// ---------------------------------------------------------------------------

test.describe("Navigation — SUPER_ADMIN", () => {
  test.beforeEach(async ({ page }) => {
    await gotoAndWait(page, "/dashboard");
  });

  test("3.1.1 — sidebar renders and is visible", async ({ page }) => {
    await expect(
      page.locator(".sidebar, [class*='sidebar']").first()
    ).toBeVisible();
  });

  test("3.1.1 — navbar renders", async ({ page }) => {
    await expect(page.locator(".navbar, nav").first()).toBeVisible();
  });

  test("3.1.5 — role badge visible in navbar", async ({ page }) => {
    // Role badge added in recent navbar enhancement
    const badge = page
      .locator(".navbar .role-badge, .navbar [class*='badge']")
      .first();
    await expect(badge).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 3.2 — Page access control
// ---------------------------------------------------------------------------

test.describe("Page access", () => {
  test("3.2.x — account settings page accessible to SUPER_ADMIN", async ({
    page,
  }) => {
    await gotoAndWait(page, `/client/${T.cuid}/account_settings`);
    await expect(page.locator(".page")).toBeVisible();
  });

  test("3.2.x — payments page accessible to SUPER_ADMIN", async ({ page }) => {
    await gotoAndWait(page, `/payments/${T.cuid}/`);
    await expect(page.locator(".page")).toBeVisible();
  });

  test("3.2.x — profile page accessible to SUPER_ADMIN", async ({ page }) => {
    await gotoAndWait(page, `/profile/${T.adminUid}`);
    await expect(page.locator(".page")).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 3.3 — Cross-tenant isolation (UI layer)
// ---------------------------------------------------------------------------

test.describe("Cross-tenant isolation", () => {
  test("3.3.x — navigating to a route with correct CUID loads page", async ({
    page,
  }) => {
    await gotoAndWait(page, `/properties/${T.cuid}/`);
    await expect(page.locator(".page")).toBeVisible();
  });

  test("3.3.x — navigating to unknown route returns 404 or redirects", async ({
    page,
  }) => {
    await page.goto("/this-route-does-not-exist");
    await page.waitForLoadState("domcontentloaded");
    // Either shows a 404 page or redirects to dashboard
    const is404 = await page.locator("text=404").isVisible();
    const isRedirected =
      page.url().includes("/dashboard") || page.url().includes("/login");
    expect(is404 || isRedirected).toBeTruthy();
  });
});
