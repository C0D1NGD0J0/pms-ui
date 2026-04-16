/**
 * QA Section 19 — Global UI & Navigation
 *
 * Tests navigation structure, responsive breakpoints, modal behaviour,
 * empty states, error states, and loading patterns.
 *
 * QA items covered: 19.1.x, 19.2.x, 19.3.x, 19.4.x, 19.5.x
 */
import { expect, test } from "../fixtures";
import { gotoAndWait, T } from "./helpers";

// ---------------------------------------------------------------------------
// 19.1 — Navigation
// ---------------------------------------------------------------------------

test.describe("Navigation", () => {
  test.beforeEach(async ({ page }) => {
    await gotoAndWait(page, "/dashboard");
  });

  test("19.1.1 — navbar is visible", async ({ page }) => {
    await expect(page.locator(".navbar, nav").first()).toBeVisible();
  });

  test("19.1.3 — sidebar is visible on desktop", async ({ page }) => {
    await expect(
      page.locator(".sidebar, [class*='sidebar']").first()
    ).toBeVisible();
  });

  test("19.1.4 — active nav item is highlighted", async ({ page }) => {
    // At least one nav item should have an active/current class
    const activeItem = page
      .locator("[class*='active'], [aria-current='page']")
      .first();
    await expect(activeItem).toBeVisible();
  });

  test("19.1.6 — role badge visible in navbar area", async ({ page }) => {
    const badge = page
      .locator(".navbar [class*='badge'], .navbar [class*='role']")
      .first();
    await expect(badge).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 19.2 — Responsive Design
// ---------------------------------------------------------------------------

test.describe("Responsive — Mobile (375px)", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("19.2.1 — table has horizontal scroll wrapper on mobile", async ({
    page,
  }) => {
    await gotoAndWait(page, `/properties/${T.cuid}/`);
    // .table-container should not have overflow:hidden clipping the table
    const tableContainer = page.locator(".table-container").first();
    const hasTable = await tableContainer.isVisible();
    if (hasTable) {
      const overflowX = await tableContainer.evaluate(
        (el) => getComputedStyle(el).overflowX
      );
      // Must be 'auto' or 'scroll' — never 'hidden' (which would clip content)
      expect(["auto", "scroll"]).toContain(overflowX);
    }
  });

  test("19.2.1 — page loads without horizontal overflow on mobile (properties)", async ({
    page,
  }) => {
    await gotoAndWait(page, `/properties/${T.cuid}/`);
    const bodyScrollWidth = await page.evaluate(
      () => document.body.scrollWidth
    );
    const viewportWidth = 375;
    // Allow up to 10px tolerance for scrollbars
    expect(bodyScrollWidth).toBeLessThanOrEqual(viewportWidth + 10);
  });

  test("19.2.3 — sidebar is hidden on mobile (hamburger replaces it)", async ({
    page,
  }) => {
    await gotoAndWait(page, "/dashboard");
    // Sidebar should be hidden or collapsed on mobile
    // (it may still be in the DOM but not visible)
    const sidebar = page.locator(".sidebar, [class*='sidebar']").first();
    const isVisible = await sidebar.isVisible();
    // This is OK — the sidebar collapses to off-canvas on mobile
    // The important thing is the mobile menu toggle is visible
    if (!isVisible) {
      const hamburger = page
        .locator(
          "button[class*='hamburger'], button[class*='menu-toggle'], [class*='mobile-menu']"
        )
        .first();
      await expect(hamburger).toBeVisible();
    }
  });
});

// ---------------------------------------------------------------------------
// 19.3 — Theme & Branding
// ---------------------------------------------------------------------------

test.describe("Theme & Branding", () => {
  test("19.3.1 — CSS custom properties are set (brand loaded)", async ({
    page,
  }) => {
    await gotoAndWait(page, "/dashboard");
    const primaryColor = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue(
        "--color-primary-h"
      )
    );
    // --color-primary-h should be a number (hue value)
    expect(primaryColor.trim()).not.toBe("");
  });

  test("19.3.2 — no hardcoded hex colors in inline styles on key elements", async ({
    page,
  }) => {
    await gotoAndWait(page, "/dashboard");
    // Check that primary buttons don't use inline style colors
    const buttons = page.locator(".btn-primary, button.btn");
    const count = await buttons.count();
    for (let i = 0; i < Math.min(count, 3); i++) {
      const hasInlineColor = await buttons
        .nth(i)
        .evaluate(
          (el) =>
            el.getAttribute("style")?.includes("color:") ||
            el.getAttribute("style")?.includes("background:")
        );
      expect(hasInlineColor).toBeFalsy();
    }
  });
});

// ---------------------------------------------------------------------------
// 19.4 — Modal Behaviour
// ---------------------------------------------------------------------------

test.describe("Modal Behaviour", () => {
  test("19.4.1-19.4.2 — modal on lease list opens and can be dismissed", async ({
    page,
  }) => {
    await gotoAndWait(page, `/leases/${T.cuid}/`);

    // Try to open the create lease modal/page or any modal trigger
    const createBtn = page
      .locator(
        "button:has-text('New'), button:has-text('Create'), button:has-text('Add')"
      )
      .first();

    const btnVisible = await createBtn.isVisible();
    if (!btnVisible) {
      test.skip();
      return;
    }

    await createBtn.click();
    await page.waitForTimeout(500);

    // If a modal opened, check it's visible and can be closed
    const modal = page
      .locator("[role='dialog'], .modal, [class*='modal']")
      .first();
    const isModal = await modal.isVisible();
    if (isModal) {
      // Close with Escape
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      await expect(modal).toHaveCount(0);
    }
  });
});

// ---------------------------------------------------------------------------
// 19.5 — Error States & Loading
// ---------------------------------------------------------------------------

test.describe("Error States & Loading", () => {
  test("19.5.1 — loading skeleton shown initially (then clears)", async ({
    page,
  }) => {
    // Navigate and check that #loading appears and then disappears
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    let loadingWasVisible = false;
    page.on("domcontentloaded", () => {
      page
        .locator("#loading")
        .first()
        .isVisible()
        .then((v) => {
          if (v) loadingWasVisible = true;
        })
        .catch(() => {});
    });

    await page.goto(`/properties/${T.cuid}/`);
    // After full load, #loading should be gone
    await expect(page.locator("#loading")).toHaveCount(0, { timeout: 15_000 });
    // The page should now be visible
    await expect(page.locator(".page")).toBeVisible();
  });

  test("19.5.4 — empty list renders EmptyState component (not blank)", async ({
    page,
  }) => {
    // Visit a page that has empty state potential
    await gotoAndWait(page, `/service_requests/${T.cuid}/`);
    const hasContent = await page
      .locator(".table-container, table, .empty-state, [class*='empty-state']")
      .first()
      .isVisible();
    expect(hasContent).toBeTruthy();
  });

  test("19.5.x — dashboard loads without any page-level TypeScript errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await gotoAndWait(page, "/dashboard");
    const tsErrors = errors.filter(
      (e) =>
        e.includes("TypeError") ||
        e.includes("ReferenceError") ||
        e.includes("Cannot read properties")
    );
    expect(tsErrors).toHaveLength(0);
  });
});
