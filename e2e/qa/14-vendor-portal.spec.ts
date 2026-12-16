/**
 * QA Section 14 — Vendor Portal
 *
 * Runs in the "vendor" project (playwright.config.ts) with the session saved by
 * global-setup for E2E_VENDOR_EMAIL. Set QA_VENDOR_PORTAL_UID to the vendor
 * organisation's vuid — the portal URL uses the vuid, not the user's uid.
 *
 * QA items covered: 14.1.x, 14.2.x, 14.3.x, 14.4.x, 14.5.x
 */
import { test, expect } from "../fixtures";
import { T, gotoAndWait } from "./helpers";

function vendorUrl(path: string): string {
  return `/vendors/${T.cuid}/${T.vendorPortalUid}${path}`;
}

// ---------------------------------------------------------------------------
// 14.1 — Vendor Dashboard
// ---------------------------------------------------------------------------

test.describe("Vendor Portal — Dashboard (requires QA_VENDOR_PORTAL_UID)", () => {
  test.beforeEach(async ({}, testInfo) => {
    if (!T.vendorPortalUid) {
      testInfo.skip(
        true,
        "Set QA_VENDOR_PORTAL_UID env var to run vendor portal tests"
      );
    }
  });

  test("14.1.1 — vendor dashboard loads", async ({ page }) => {
    await gotoAndWait(page, vendorUrl("/dashboard"));
    await expect(page.locator(".page")).toBeVisible();
  });

  test("14.1.1 — no console errors on vendor dashboard", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));
    await gotoAndWait(page, vendorUrl("/dashboard"));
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
// 14.2 — Vendor Jobs
// ---------------------------------------------------------------------------

test.describe("Vendor Portal — Jobs (requires QA_VENDOR_PORTAL_UID)", () => {
  test.beforeEach(async ({}, testInfo) => {
    if (!T.vendorPortalUid) {
      testInfo.skip(
        true,
        "Set QA_VENDOR_PORTAL_UID env var to run vendor portal tests"
      );
    }
  });

  test("14.2.1 — vendor jobs page loads", async ({ page }) => {
    await gotoAndWait(page, vendorUrl("/jobs"));
    await expect(page.locator(".page")).toBeVisible();
  });

  test("14.2.1 — shows job list or empty state", async ({ page }) => {
    await gotoAndWait(page, vendorUrl("/jobs"));
    const hasTable = await page
      .locator(".table-container, table")
      .first()
      .isVisible();
    const hasEmpty = await page.locator(".empty-state").isVisible();
    expect(hasTable || hasEmpty).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// 14.3 — Vendor Payments
// ---------------------------------------------------------------------------

test.describe("Vendor Portal — Payments (requires QA_VENDOR_PORTAL_UID)", () => {
  test.beforeEach(async ({}, testInfo) => {
    if (!T.vendorPortalUid) {
      testInfo.skip(
        true,
        "Set QA_VENDOR_PORTAL_UID env var to run vendor portal tests"
      );
    }
  });

  test("14.3.1 — vendor payments page loads", async ({ page }) => {
    await gotoAndWait(page, vendorUrl("/payments"));
    await expect(page.locator(".page")).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 14.4 — Vendor Payout Setup
// ---------------------------------------------------------------------------

test.describe("Vendor Portal — Payout Setup (requires QA_VENDOR_PORTAL_UID)", () => {
  test.beforeEach(async ({}, testInfo) => {
    if (!T.vendorPortalUid) {
      testInfo.skip(
        true,
        "Set QA_VENDOR_PORTAL_UID env var to run vendor portal tests"
      );
    }
  });

  test("14.4.1 — payout setup page loads", async ({ page }) => {
    await gotoAndWait(page, vendorUrl("/payout-setup"));
    await expect(page.locator(".page")).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 14.5 — Vendor Profile
// ---------------------------------------------------------------------------

test.describe("Vendor Portal — Profile (requires QA_VENDOR_PORTAL_UID)", () => {
  test.beforeEach(async ({}, testInfo) => {
    if (!T.vendorPortalUid) {
      testInfo.skip(
        true,
        "Set QA_VENDOR_PORTAL_UID env var to run vendor portal tests"
      );
    }
  });

  test("14.5.1 — vendor profile page loads", async ({ page }) => {
    await gotoAndWait(page, vendorUrl("/profile"));
    await expect(page.locator(".page")).toBeVisible();
  });
});
