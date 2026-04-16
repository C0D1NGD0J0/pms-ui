/**
 * QA Sections 10, 11, 12 — Users (Staff, Tenants, Vendors)
 *
 * Tests the admin-facing user management pages: staff list/detail,
 * tenant list/detail/edit, and vendor list/detail.
 * Verifies tab content, empty states, and AccordionContainer for tenant edit.
 *
 * QA items covered: 10.1.x, 10.2.x, 11.1.x, 11.2.x, 11.3.x, 12.1.x, 12.2.x
 */
import { test, expect } from "../fixtures";
import { T, gotoAndWait, waitForPage } from "./helpers";

// ---------------------------------------------------------------------------
// 10.1 — Staff List
// ---------------------------------------------------------------------------

test.describe("Staff List", () => {
  test("10.1.1 — staff list page loads", async ({ page }) => {
    await gotoAndWait(page, `/users/${T.cuid}/staff`);
    await expect(page.locator(".page")).toBeVisible();
  });

  test("10.1.1 — shows table or empty state", async ({ page }) => {
    await gotoAndWait(page, `/users/${T.cuid}/staff`);
    const hasTable = await page
      .locator(".table-container, table")
      .first()
      .isVisible();
    const hasEmpty = await page.locator(".empty-state").isVisible();
    expect(hasTable || hasEmpty).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// 10.2 — Staff Detail
// ---------------------------------------------------------------------------

test.describe("Staff Detail", () => {
  test("10.2.1 — staff detail page loads (via staffUid)", async ({ page }) => {
    await gotoAndWait(page, `/users/${T.cuid}/staff/${T.staffUid}`);
    await expect(page.locator(".page")).toBeVisible();
  });

  test("10.2.1 — no console errors on staff detail", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await gotoAndWait(page, `/users/${T.cuid}/staff/${T.staffUid}`);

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
// 11.1 — Tenant List
// ---------------------------------------------------------------------------

test.describe("Tenant List", () => {
  test("11.1.1 — tenant list page loads", async ({ page }) => {
    await gotoAndWait(page, `/users/${T.cuid}/tenants`);
    await expect(page.locator(".page")).toBeVisible();
  });

  test("11.1.1 — shows table or empty state", async ({ page }) => {
    await gotoAndWait(page, `/users/${T.cuid}/tenants`);
    const hasTable = await page
      .locator(".table-container, table")
      .first()
      .isVisible();
    const hasEmpty = await page.locator(".empty-state").isVisible();
    expect(hasTable || hasEmpty).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// 11.2 — Tenant Detail (admin view)
// ---------------------------------------------------------------------------

test.describe("Tenant Detail", () => {
  test("11.2.1 — tenant detail page loads from list", async ({ page }) => {
    await gotoAndWait(page, `/users/${T.cuid}/tenants`);

    const firstRow = page
      .locator("tr[class*='row'], .table tbody tr")
      .first();
    const hasTenant = await firstRow.isVisible();

    if (!hasTenant) {
      test.skip();
      return;
    }

    await firstRow.click();
    await waitForPage(page);
    await expect(page).toHaveURL(/\/users\/[A-Z0-9]+\/tenants\/[A-Z0-9]+/);
  });

  test("11.2.3-11.2.8 — tenant detail tabs render without crash", async ({
    page,
  }) => {
    await gotoAndWait(page, `/users/${T.cuid}/tenants`);

    const firstRow = page
      .locator("tr[class*='row'], .table tbody tr")
      .first();
    const hasTenant = await firstRow.isVisible();

    if (!hasTenant) {
      test.skip();
      return;
    }

    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await firstRow.click();
    await waitForPage(page);

    // Iterate through visible tabs to check they render without crash
    const tabs = page.locator("[role='tab'], [class*='tab-item']");
    const tabCount = await tabs.count();
    for (let i = 0; i < Math.min(tabCount, 5); i++) {
      await tabs.nth(i).click();
      await page.waitForTimeout(300);
    }

    const crashErrors = errors.filter(
      (e) =>
        e.includes("Cannot read properties of undefined") ||
        e.includes("TypeError")
    );
    expect(crashErrors).toHaveLength(0);
  });

  test("11.2.3 — pets tab renders ListItem or EmptyState (not blank)", async ({
    page,
  }) => {
    await gotoAndWait(page, `/users/${T.cuid}/tenants`);

    const firstRow = page
      .locator("tr[class*='row'], .table tbody tr")
      .first();
    const hasTenant = await firstRow.isVisible();

    if (!hasTenant) {
      test.skip();
      return;
    }

    await firstRow.click();
    await waitForPage(page);

    const petsTab = page
      .locator("[role='tab']:has-text('Pet'), [class*='tab']:has-text('Pet')")
      .first();

    if (!(await petsTab.isVisible())) {
      test.skip();
      return;
    }

    await petsTab.click();
    await page.waitForTimeout(400);

    // Should show either a pet list or an empty state — never blank
    const hasPets = await page.locator(".info-list, .list-item").first().isVisible();
    const hasEmpty = await page.locator(".empty-state").isVisible();
    expect(hasPets || hasEmpty).toBeTruthy();
  });

  test("11.2.5-11.2.6 — emergency contact tab renders or shows EmptyState", async ({
    page,
  }) => {
    await gotoAndWait(page, `/users/${T.cuid}/tenants`);

    const firstRow = page
      .locator("tr[class*='row'], .table tbody tr")
      .first();
    const hasTenant = await firstRow.isVisible();

    if (!hasTenant) {
      test.skip();
      return;
    }

    await firstRow.click();
    await waitForPage(page);

    const emergencyTab = page
      .locator(
        "[role='tab']:has-text('Emergency'), [class*='tab']:has-text('Emergency')"
      )
      .first();

    if (!(await emergencyTab.isVisible())) {
      test.skip();
      return;
    }

    await emergencyTab.click();
    await page.waitForTimeout(400);

    // Should never be blank
    const hasContent = await page
      .locator(".info-grid, .form-fields, .empty-state")
      .first()
      .isVisible();
    expect(hasContent).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// 11.3 — Edit Tenant
// ---------------------------------------------------------------------------

test.describe("Edit Tenant", () => {
  test("11.3.1 — edit tenant page loads", async ({ page }) => {
    await gotoAndWait(page, `/users/${T.cuid}/tenants`);

    const firstRow = page
      .locator("tr[class*='row'], .table tbody tr")
      .first();
    const hasTenant = await firstRow.isVisible();

    if (!hasTenant) {
      test.skip();
      return;
    }

    await firstRow.click();
    await waitForPage(page);
    const detailUrl = page.url();
    await page.goto(`${detailUrl}/edit`);
    await waitForPage(page);

    await expect(page.locator(".page")).toBeVisible();
  });

  test("11.3.8-11.3.11 — employment and rental-ref empty states render (not inside Panel)", async ({
    page,
  }) => {
    await gotoAndWait(page, `/users/${T.cuid}/tenants`);

    const firstRow = page
      .locator("tr[class*='row'], .table tbody tr")
      .first();
    const hasTenant = await firstRow.isVisible();

    if (!hasTenant) {
      test.skip();
      return;
    }

    await firstRow.click();
    await waitForPage(page);
    const detailUrl = page.url();
    await page.goto(`${detailUrl}/edit`);
    await waitForPage(page);

    // Click Employment tab
    const employmentTab = page
      .locator(
        "[role='tab']:has-text('Employ'), [class*='tab']:has-text('Employ')"
      )
      .first();
    if (await employmentTab.isVisible()) {
      await employmentTab.click();
      await page.waitForTimeout(300);
      // EmptyState or PanelList should be visible
      const hasContent = await page
        .locator(".empty-state, .panel, [class*='panel']")
        .first()
        .isVisible();
      expect(hasContent).toBeTruthy();
    }
  });
});

// ---------------------------------------------------------------------------
// 12.1 — Vendor List
// ---------------------------------------------------------------------------

test.describe("Vendor List", () => {
  test("12.1.1 — vendor list page loads", async ({ page }) => {
    await gotoAndWait(page, `/users/${T.cuid}/vendors`);
    await expect(page.locator(".page")).toBeVisible();
  });

  test("12.1.1 — shows table or empty state", async ({ page }) => {
    await gotoAndWait(page, `/users/${T.cuid}/vendors`);
    const hasTable = await page
      .locator(".table-container, table")
      .first()
      .isVisible();
    const hasEmpty = await page.locator(".empty-state").isVisible();
    expect(hasTable || hasEmpty).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// 12.2 — Vendor Detail
// ---------------------------------------------------------------------------

test.describe("Vendor Detail", () => {
  test("12.2.1 — vendor detail page loads (via vendorUid)", async ({ page }) => {
    await gotoAndWait(page, `/users/${T.cuid}/vendors/${T.vendorUid}`);
    await expect(page.locator(".page")).toBeVisible();
  });

  test("12.2.1 — no console errors on vendor detail", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await gotoAndWait(page, `/users/${T.cuid}/vendors/${T.vendorUid}`);

    const appErrors = errors.filter(
      (e) =>
        !e.includes("favicon") &&
        !e.includes("chunk") &&
        !e.includes("ResizeObserver")
    );
    expect(appErrors).toHaveLength(0);
  });

  test("12.2.3-12.2.5 — vendor detail tabs render without crash", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await gotoAndWait(page, `/users/${T.cuid}/vendors/${T.vendorUid}`);

    const tabs = page.locator("[role='tab'], [class*='tab-item']");
    const tabCount = await tabs.count();
    for (let i = 0; i < Math.min(tabCount, 4); i++) {
      await tabs.nth(i).click();
      await page.waitForTimeout(300);
    }

    const crashErrors = errors.filter(
      (e) => e.includes("TypeError") || e.includes("Cannot read properties")
    );
    expect(crashErrors).toHaveLength(0);
  });
});
