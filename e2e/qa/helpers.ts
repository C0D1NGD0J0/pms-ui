import { Page, expect } from "@playwright/test";

// ---------------------------------------------------------------------------
// QA TEST CONSTANTS
//
// These IDs match the dev-seed database. Update if your seed data differs.
// For tenant/vendor portal tests, set QA_TENANT_UID and QA_VENDOR_PORTAL_UID
// as environment variables, or update the values below.
// ---------------------------------------------------------------------------

export const T = {
  cuid: "MMQHHVX09JJT",
  adminUid: "IRAOW2Z2E6WP",
  vendorUid: "GNTM8EMXMA2Z",
  staffUid:
    "9c2ee2e401a07a163cc24a19361eb4cd382dcaf826cb90c7f233c6f2f5e1ab0e",
  // Portal UIDs for the tenant/vendor user accounts (not the admin viewing them)
  tenantUid: process.env.QA_TENANT_UID ?? "",
  vendorPortalUid: process.env.QA_VENDOR_PORTAL_UID ?? "",
};

// ---------------------------------------------------------------------------
// PAGE WAIT HELPERS
// ---------------------------------------------------------------------------

/**
 * Wait for all #loading overlays to clear and the .page wrapper to appear.
 * This mirrors the pattern used in baseline.spec.ts.
 */
export async function waitForPage(
  page: Page,
  timeout = 15_000
): Promise<void> {
  await expect(page.locator("#loading")).toHaveCount(0, { timeout });
  await page
    .locator(".page")
    .first()
    .waitFor({ state: "visible", timeout });
}

/**
 * Navigate to a URL and wait for the page to fully load.
 */
export async function gotoAndWait(
  page: Page,
  url: string,
  timeout = 15_000
): Promise<void> {
  await page.goto(url);
  await waitForPage(page, timeout);
}

/**
 * Assert that a toast notification appears (openNotification() pattern).
 * Looks for Ant Design notification container.
 */
export async function expectToast(page: Page, text: string): Promise<void> {
  await expect(page.locator(`.ant-notification-notice`)).toContainText(text, {
    timeout: 8_000,
  });
}

/**
 * Assert that the EmptyState component is visible on the page.
 * Looks for the .empty-state class used by <EmptyState />.
 */
export async function expectEmptyState(page: Page): Promise<void> {
  await expect(page.locator(".empty-state")).toBeVisible({ timeout: 8_000 });
}

/**
 * Skip test with a clear message if required env var is not set.
 */
export function requireEnv(key: keyof typeof T, testFn: () => void): void {
  if (!T[key]) {
    // eslint-disable-next-line no-console
    console.warn(
      `⚠️  Test skipped — set ${key === "tenantUid" ? "QA_TENANT_UID" : "QA_VENDOR_PORTAL_UID"} env var`
    );
  } else {
    testFn();
  }
}
