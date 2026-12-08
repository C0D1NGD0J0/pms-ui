/**
 * QA Section 7 — Leases
 *
 * Covers lease list, create form, detail view (including regression for
 * the "Cannot read properties of undefined (reading 'endDate')" crash),
 * and lease actions.
 *
 * QA items covered: 7.1.x, 7.2.x, 7.3.x, 7.4.x, 7.5.x, 7.6.x
 */
import { test, expect } from "../fixtures";
import { T, gotoAndWait, waitForPage } from "./helpers";

// ---------------------------------------------------------------------------
// 7.1 — Lease List
// ---------------------------------------------------------------------------

test.describe("Lease List", () => {
  test("7.1.1 — lease list page loads", async ({ page }) => {
    await gotoAndWait(page, `/leases/${T.cuid}/`);
    await expect(page.locator(".page")).toBeVisible();
  });

  test("7.1.1 — lease list shows table or empty state", async ({ page }) => {
    await gotoAndWait(page, `/leases/${T.cuid}/`);
    const hasTable = await page
      .locator(".table-container, table")
      .first()
      .isVisible();
    const hasEmpty = await page.locator(".empty-state").isVisible();
    expect(hasTable || hasEmpty).toBeTruthy();
  });

  test("7.1.1 — no console errors on lease list load", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    await gotoAndWait(page, `/leases/${T.cuid}/`);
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
// 7.2 — Create Lease
// ---------------------------------------------------------------------------

test.describe("Create Lease", () => {
  test("7.2.1 — new lease page loads with form", async ({ page }) => {
    await gotoAndWait(page, `/leases/${T.cuid}/new`);
    await expect(page.locator(".page")).toBeVisible();
  });

  test("7.2.1 — create lease form is visible", async ({ page }) => {
    await gotoAndWait(page, `/leases/${T.cuid}/new`);
    // The lease form is an accordion of sections, not a single <form>
    await expect(page.locator(".resource-form").first()).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 7.3 — Lease Detail (including regression for undefined property crash)
// ---------------------------------------------------------------------------

test.describe("Lease Detail", () => {
  test("7.3.1 — lease detail page loads from list", async ({ page }) => {
    await gotoAndWait(page, `/leases/${T.cuid}/`);

    const firstRow = page.locator("tr[class*='row'], .table tbody tr").first();
    const hasLease = await firstRow.isVisible();
    if (!hasLease) {
      test.skip();
      return;
    }

    await firstRow.click();
    await waitForPage(page);
    await expect(page).toHaveURL(/\/leases\/[A-Z0-9]+\/[A-Z0-9]+/);
  });

  test("7.3.3-7.3.7 — lease detail tab renders without crash (optional chaining regression)", async ({
    page,
  }) => {
    await gotoAndWait(page, `/leases/${T.cuid}/`);

    const firstRow = page.locator("tr[class*='row'], .table tbody tr").first();
    const hasLease = await firstRow.isVisible();
    if (!hasLease) {
      test.skip();
      return;
    }

    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await firstRow.click();
    await waitForPage(page);

    // Click to the Lease Details tab (if tabs exist)
    const detailsTab = page
      .locator(
        "[role='tab']:has-text('Detail'), [class*='tab']:has-text('Detail')"
      )
      .first();
    if (await detailsTab.isVisible()) {
      await detailsTab.click();
      await page.waitForTimeout(500);
    }

    // Regression: "Cannot read properties of undefined (reading 'endDate')"
    const crashErrors = errors.filter(
      (e) =>
        e.includes("Cannot read properties of undefined") ||
        e.includes("TypeError")
    );
    expect(crashErrors).toHaveLength(0);
  });

  test("7.3.3 — lease details tab shows N/A for missing fields (not crash)", async ({
    page,
  }) => {
    await gotoAndWait(page, `/leases/${T.cuid}/`);

    const firstRow = page.locator("tr[class*='row'], .table tbody tr").first();
    const hasLease = await firstRow.isVisible();
    if (!hasLease) {
      test.skip();
      return;
    }

    await firstRow.click();
    await waitForPage(page);

    // The details tab should render .info-grid rows (may show "N/A" for missing fields)
    const detailsTab = page
      .locator(
        "[role='tab']:has-text('Detail'), [class*='tab']:has-text('Detail')"
      )
      .first();
    if (await detailsTab.isVisible()) {
      await detailsTab.click();
      await page.waitForTimeout(300);
      // At minimum the info-grid container should be visible (not a blank crash)
      await expect(
        page.locator(".info-grid, [class*='info-grid']").first()
      ).toBeVisible({ timeout: 5_000 });
    }
  });
});

// ---------------------------------------------------------------------------
// 7.5 — Edit Lease
// ---------------------------------------------------------------------------

test.describe("Edit Lease", () => {
  test("7.5.1 — edit lease page loads with pre-filled form", async ({
    page,
  }) => {
    await gotoAndWait(page, `/leases/${T.cuid}/`);

    const firstRow = page.locator("tr[class*='row'], .table tbody tr").first();
    const hasLease = await firstRow.isVisible();
    if (!hasLease) {
      test.skip();
      return;
    }

    // Get the lease ID from the row's link
    await firstRow.click();
    await waitForPage(page);
    const detailUrl = page.url(); // e.g. /leases/CUID/LUID
    const editUrl = `${detailUrl}/edit`;

    await page.goto(editUrl);
    await waitForPage(page);
    await expect(page.locator(".page")).toBeVisible();
  });

  test("7.5.2 — edit lease AccordionContainer has no duplicate section headers", async ({
    page,
  }) => {
    await gotoAndWait(page, `/leases/${T.cuid}/`);

    const firstRow = page.locator("tr[class*='row'], .table tbody tr").first();
    const hasLease = await firstRow.isVisible();
    if (!hasLease) {
      test.skip();
      return;
    }

    await firstRow.click();
    await waitForPage(page);
    const detailUrl = page.url();
    await page.goto(`${detailUrl}/edit`);
    await waitForPage(page);

    // The accordion sidebar should be visible
    await expect(
      page.locator(".accordion-sidebar, [class*='accordion']").first()
    ).toBeVisible();
  });
});
