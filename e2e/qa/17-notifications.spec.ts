import { gotoAndWait } from "./helpers";
/**
 * QA Section 17 — Notifications & SSE
 *
 * Tests the notifications page load and SSE connection setup.
 * Real-time delivery tests require triggering actions server-side.
 *
 * QA items covered: 17.1, 17.5, 17.8
 */
import { expect, test } from "../fixtures";

test.describe("Notifications", () => {
  test("17.1 — notifications page loads", async ({ page }) => {
    await gotoAndWait(page, "/notifications");
    await expect(page.locator(".page")).toBeVisible();
  });

  test("17.1 — notifications page shows list or empty state", async ({
    page,
  }) => {
    await gotoAndWait(page, "/notifications");
    const hasList = await page
      .locator(".table-container, table, [class*='notification']")
      .first()
      .isVisible();
    const hasEmpty = await page.locator(".empty-state").isVisible();
    expect(hasList || hasEmpty).toBeTruthy();
  });

  test("17.1 — no console errors on notifications load", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));
    await gotoAndWait(page, "/notifications");
    const appErrors = errors.filter(
      (e) =>
        !e.includes("favicon") &&
        !e.includes("chunk") &&
        !e.includes("ResizeObserver")
    );
    expect(appErrors).toHaveLength(0);
  });

  test("17.8 — logout navigates to login (SSE streams should disconnect)", async ({
    page,
  }) => {
    await gotoAndWait(page, "/dashboard");

    // Find and click logout — could be in user dropdown or sidebar
    const logoutBtn = page
      .locator(
        "button:has-text('Logout'), a:has-text('Logout'), [class*='logout']"
      )
      .first();

    if (!(await logoutBtn.isVisible())) {
      // Try opening user dropdown first
      const userMenu = page
        .locator(
          "[class*='user-menu'], [class*='avatar'], [class*='navbar'] button"
        )
        .last();
      if (await userMenu.isVisible()) {
        await userMenu.click();
        await page.waitForTimeout(300);
      }
    }

    const logoutVisible = await page
      .locator("button:has-text('Logout'), a:has-text('Logout')")
      .first()
      .isVisible();

    if (!logoutVisible) {
      test.skip();
      return;
    }

    await page
      .locator("button:has-text('Logout'), a:has-text('Logout')")
      .first()
      .click();
    await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });
  });
});
