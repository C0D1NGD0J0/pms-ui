/**
 * QA Sections 5 & 6 — Properties & Property Units
 *
 * Tests run as SUPER_ADMIN. Covers list loading, navigation to create/detail,
 * and empty state rendering.
 *
 * QA items covered: 5.1.x, 5.2.x, 5.3.x, 5.4.x, 6.1.x
 */
import { test, expect } from "../fixtures";
import { T, gotoAndWait, waitForPage } from "./helpers";

// ---------------------------------------------------------------------------
// 5.1 — Property List
// ---------------------------------------------------------------------------

test.describe("Property List", () => {
  test("5.1.1 — property list page loads", async ({ page }) => {
    await gotoAndWait(page, `/properties/${T.cuid}/`);
    await expect(page.locator(".page")).toBeVisible();
  });

  test("5.1.1 — property list shows table or empty state", async ({ page }) => {
    await gotoAndWait(page, `/properties/${T.cuid}/`);
    // Either the table or the empty-state component should be visible
    const hasTable = await page
      .locator(".table-container, table")
      .first()
      .isVisible();
    const hasEmpty = await page.locator(".empty-state").isVisible();
    expect(hasTable || hasEmpty).toBeTruthy();
  });

  test("5.1.1 — no console errors on property list load", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    await gotoAndWait(page, `/properties/${T.cuid}/`);
    // Filter out known third-party noise
    const appErrors = errors.filter(
      (e) =>
        !e.includes("favicon") &&
        !e.includes("chunk") &&
        !e.includes("ResizeObserver")
    );
    expect(appErrors).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// 5.2 — Create Property
// ---------------------------------------------------------------------------

test.describe("Create Property", () => {
  test("5.2.1 — new property page loads with form", async ({ page }) => {
    await gotoAndWait(page, `/properties/${T.cuid}/new`);
    await expect(page.locator(".page")).toBeVisible();
  });

  test("5.2.1 — create property form has at least one input step", async ({
    page,
  }) => {
    await gotoAndWait(page, `/properties/${T.cuid}/new`);
    // The page opens on a CSV-or-manual chooser
    await page.locator(".create-method-selector__alt-link").click();
    await expect(page.locator(".resource-form").first()).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 5.3 — Property Detail
// ---------------------------------------------------------------------------

test.describe("Property Detail", () => {
  // This test navigates from the list to the first property detail page
  test("5.3.1 — clicking a property from list navigates to detail", async ({
    page,
  }) => {
    await gotoAndWait(page, `/properties/${T.cuid}/`);

    // Try to click the first property row/card
    const firstProperty = page
      .locator("tr[class*='row'], .table tbody tr, [class*='property-card']")
      .first();

    const hasProperty = await firstProperty.isVisible();
    if (!hasProperty) {
      test.skip(); // No properties in DB — skip
      return;
    }

    await firstProperty.click();
    await waitForPage(page);
    // URL should now include a property ID
    await expect(page).toHaveURL(/\/properties\/[A-Z0-9]+\/[A-Z0-9]+/);
  });

  test("5.3.1 — no console errors on property detail load", async ({
    page,
  }) => {
    await gotoAndWait(page, `/properties/${T.cuid}/`);

    const firstProperty = page
      .locator("tr[class*='row'], .table tbody tr")
      .first();

    const hasProperty = await firstProperty.isVisible();
    if (!hasProperty) {
      test.skip();
      return;
    }

    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await firstProperty.click();
    await waitForPage(page);

    const appErrors = errors.filter(
      (e) =>
        !e.includes("favicon") &&
        !e.includes("chunk") &&
        !e.includes("ResizeObserver")
    );
    expect(appErrors).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// 6.1 — Property Units
// ---------------------------------------------------------------------------

test.describe("Property Units", () => {
  test("6.1.1 — units tab visible on property detail", async ({ page }) => {
    await gotoAndWait(page, `/properties/${T.cuid}/`);

    const firstProperty = page
      .locator("tr[class*='row'], .table tbody tr")
      .first();

    const hasProperty = await firstProperty.isVisible();
    if (!hasProperty) {
      test.skip();
      return;
    }

    await firstProperty.click();
    await waitForPage(page);

    // Units tab should be present
    const unitsTab = page
      .locator("[role='tab']:has-text('Unit'), [class*='tab']:has-text('Unit')")
      .first();
    await expect(unitsTab).toBeVisible();
  });
});
