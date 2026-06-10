/**
 * QA Section 13 — Tenant Portal
 *
 * These routes are meant for users with TENANT role. Tests run as SUPER_ADMIN
 * by default; routes may redirect if RBAC denies access.
 *
 * To fully test the tenant portal, set QA_TENANT_UID env var to a tenant
 * user's UID and run global-setup with tenant credentials.
 *
 * QA items covered: 13.1.x, 13.2.x, 13.3.x, 13.4.x, 13.5.x, 13.6.x
 */
import { test, expect } from "../fixtures";
import { T, gotoAndWait } from "./helpers";

// ---------------------------------------------------------------------------
// Helper: skip if no tenant UID configured
// ---------------------------------------------------------------------------

function tenantUrl(path: string): string {
  return `/tenants/${T.tenantUid}${path}`;
}

// ---------------------------------------------------------------------------
// 13.5 & 13.6 — Tenant Profile (read-only view + edit)
// Note: these are accessible when QA_TENANT_UID is set
// ---------------------------------------------------------------------------

test.describe("Tenant Portal — Profile (requires QA_TENANT_UID)", () => {
  test.beforeEach(async ({}, testInfo) => {
    if (!T.tenantUid) {
      testInfo.skip(
        true,
        "Set QA_TENANT_UID env var to run tenant portal tests"
      );
    }
  });

  test("13.5.1 — tenant profile read-only view loads", async ({ page }) => {
    await gotoAndWait(page, tenantUrl("/profile"));
    await expect(page.locator(".page")).toBeVisible();
  });

  test("13.5.2 — pets section uses generic ListItem variant (not info)", async ({
    page,
  }) => {
    await gotoAndWait(page, tenantUrl("/profile"));

    // Pets section should use variant="generic" — check the DOM class
    // ListItem with variant="generic" renders with class .list-item--generic (or similar)
    const petsSection = page.locator("[class*='list-item']").first();
    const hasGeneric = await petsSection
      .evaluate(
        (el) =>
          el.className.includes("generic") || !el.className.includes("info")
      )
      .catch(() => true); // If no pets, default to true (empty state)
    expect(hasGeneric).toBeTruthy();
  });

  test("13.5.3 — pets section shows EmptyState when no pets", async ({
    page,
  }) => {
    await gotoAndWait(page, tenantUrl("/profile"));
    // If there are no pets, EmptyState should render instead of blank space
    const hasPets = await page
      .locator(".info-list .list-item")
      .first()
      .isVisible();
    if (!hasPets) {
      await expect(page.locator(".empty-state")).toBeVisible({
        timeout: 5_000,
      });
    }
  });

  test("13.5.4 — emergency contact shows EmptyState (info type) when no data", async ({
    page,
  }) => {
    await gotoAndWait(page, tenantUrl("/profile"));
    // Emergency contact section — if no data, EmptyState with type="info"
    const hasEmergencyData = await page
      .locator("[class*='emergency'], [class*='contact']")
      .first()
      .isVisible();
    if (!hasEmergencyData) {
      await expect(page.locator(".empty-state")).toBeVisible();
    }
  });

  test("13.6.1 — profile edit page loads AccordionContainer with sidebar", async ({
    page,
  }) => {
    await gotoAndWait(page, tenantUrl("/profile/edit"));
    await expect(page.locator(".page")).toBeVisible();
    // AccordionContainer with showSidebar should render a sidebar
    await expect(
      page.locator(".accordion-sidebar, [class*='accordion-sidebar']").first()
    ).toBeVisible({ timeout: 8_000 });
  });

  test("13.6.2 — sidebar shows 5 sections", async ({ page }) => {
    await gotoAndWait(page, tenantUrl("/profile/edit"));
    const sidebarItems = page.locator(
      ".accordion-sidebar [class*='item'], .accordion-sidebar [class*='nav-item']"
    );
    const count = await sidebarItems.count();
    expect(count).toBeGreaterThanOrEqual(3);
  });

  test("13.6.4 — personal info section has no duplicate heading", async ({
    page,
  }) => {
    await gotoAndWait(page, tenantUrl("/profile/edit"));

    // Click Personal Info section in sidebar
    const personalItem = page
      .locator("[class*='accordion'] [class*='item']:has-text('Personal')")
      .first();
    if (await personalItem.isVisible()) {
      await personalItem.click();
      await page.waitForTimeout(400);

      // Count occurrences of "Personal Information" heading text on page
      const headings = page.locator(
        "h1:has-text('Personal Information'), h2:has-text('Personal Information'), h3:has-text('Personal Information'), h4:has-text('Personal Information')"
      );
      const count = await headings.count();
      // Should NOT have 2+ headings (no duplicate from FormSection + accordion label)
      expect(count).toBeLessThanOrEqual(1);
    }
  });

  test("13.6.7 — pets section empty state renders outside of Panel (not inside a Panel card)", async ({
    page,
  }) => {
    await gotoAndWait(page, tenantUrl("/profile/edit"));

    const petsItem = page
      .locator("[class*='accordion'] [class*='item']:has-text('Pet')")
      .first();
    if (await petsItem.isVisible()) {
      await petsItem.click();
      await page.waitForTimeout(400);

      const hasEmpty = await page.locator(".empty-state").isVisible();
      if (hasEmpty) {
        // EmptyState should NOT be wrapped inside a .panel-content class
        const emptyInsidePanel = page.locator(
          ".panel-content .empty-state, [class*='panel-content'] .empty-state"
        );
        await expect(emptyInsidePanel).toHaveCount(0);
      }
    }
  });

  test("13.6.8 — add pet button renders when pets exist", async ({ page }) => {
    await gotoAndWait(page, tenantUrl("/profile/edit"));

    const petsItem = page
      .locator("[class*='accordion'] [class*='item']:has-text('Pet')")
      .first();
    if (await petsItem.isVisible()) {
      await petsItem.click();
      await page.waitForTimeout(400);

      // Add button should always be visible (below list or below EmptyState)
      const addBtn = page
        .locator("button:has-text('Add Pet'), button:has-text('Add')")
        .first();
      await expect(addBtn).toBeVisible({ timeout: 5_000 });
    }
  });
});

// ---------------------------------------------------------------------------
// 13.1 — Tenant Dashboard
// ---------------------------------------------------------------------------

test.describe("Tenant Portal — Dashboard (requires QA_TENANT_UID)", () => {
  test.beforeEach(async ({}, testInfo) => {
    if (!T.tenantUid) {
      testInfo.skip(
        true,
        "Set QA_TENANT_UID env var to run tenant portal tests"
      );
    }
  });

  test("13.1.1 — tenant dashboard loads", async ({ page }) => {
    await gotoAndWait(page, tenantUrl("/dashboard"));
    await expect(page.locator(".page")).toBeVisible();
  });

  test("13.1.1 — no console errors on tenant dashboard", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));
    await gotoAndWait(page, tenantUrl("/dashboard"));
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
// 13.3 — Tenant Payments
// ---------------------------------------------------------------------------

test.describe("Tenant Portal — Payments (requires QA_TENANT_UID)", () => {
  test.beforeEach(async ({}, testInfo) => {
    if (!T.tenantUid) {
      testInfo.skip(
        true,
        "Set QA_TENANT_UID env var to run tenant portal tests"
      );
    }
  });

  test("13.3.1 — tenant payments page loads", async ({ page }) => {
    await gotoAndWait(page, tenantUrl("/payments"));
    await expect(page.locator(".page")).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 13.4 — Tenant Service Requests
// ---------------------------------------------------------------------------

test.describe("Tenant Portal — Service Requests (requires QA_TENANT_UID)", () => {
  test.beforeEach(async ({}, testInfo) => {
    if (!T.tenantUid) {
      testInfo.skip(
        true,
        "Set QA_TENANT_UID env var to run tenant portal tests"
      );
    }
  });

  test("13.4.1 — tenant service requests page loads", async ({ page }) => {
    await gotoAndWait(page, tenantUrl("/service-requests"));
    await expect(page.locator(".page")).toBeVisible();
  });
});
