/**
 * QA Section 3b — Plan-based feature gating
 *
 * Runs as the default SUPER_ADMIN session. The seed account is on a paid plan, so the
 * entitlements response is rewritten to look like an Essential plan (gated features off).
 * The API still enforces the real plan; these tests cover what the UI shows.
 */
import type { Page } from "@playwright/test";

import { test, expect } from "../fixtures";
import { T, gotoAndWait } from "./helpers";

const GATED_FEATURES = [
  "maintenanceRequestService",
  "inspectionService",
  "reportingAnalytics",
  "guestPassService",
  "vendorManagement",
  "facilityWallet",
];

/** Rewrites the entitlements response so the listed features are off. */
async function useEssentialPlan(page: Page): Promise<void> {
  await page.route("**/api/v1/subscriptions/*/entitlements", async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    for (const feature of GATED_FEATURES) {
      if (body.data?.clientEntitlements) {
        body.data.clientEntitlements[feature] = false;
      }
      if (body.data?.subscription?.entitlements) {
        body.data.subscription.entitlements[feature] = false;
      }
    }
    await route.fulfill({ response, json: body });
  });
}

test.describe("Plan without inspections, reports, service requests — admin", () => {
  test.beforeEach(async ({ page }) => {
    await useEssentialPlan(page);
  });

  test("3b.1 — sidebar shows the gated links locked, not hidden", async ({
    page,
  }) => {
    await gotoAndWait(page, "/dashboard");
    const locked = page.locator(".sidebar__navbar-item--locked");

    await expect(locked.filter({ hasText: "Inspections" })).toBeVisible();
    await expect(locked.filter({ hasText: "Reports" })).toBeVisible();
    await expect(locked.filter({ hasText: "Service Requests" })).toBeVisible();
  });

  test("3b.2 — a locked link opens the upgrade page", async ({ page }) => {
    await gotoAndWait(page, "/dashboard");
    await page
      .locator(".sidebar__navbar-item--locked")
      .filter({ hasText: "Inspections" })
      .locator("a")
      .click();

    // The dev server compiles the page on first visit, so allow extra time
    await expect(page.locator(".upgrade-required")).toBeVisible({
      timeout: 30_000,
    });
    await expect(
      page.getByText("Inspections requires an upgrade")
    ).toBeVisible();
  });

  test("3b.3 — typing a gated URL shows the upgrade page", async ({ page }) => {
    await page.goto(`/reports/${T.cuid}`);

    await expect(page.locator(".upgrade-required")).toBeVisible();
  });

  test("3b.4 — property page hides gated tabs", async ({ page }) => {
    await gotoAndWait(page, `/properties/${T.cuid}`);
    // First property's detail link (its href is /properties/{cuid}/{pid})
    const detailHref = await page
      .locator(
        `a[href^='/properties/${T.cuid}/']:not([href$='/new']):not([href$='/edit'])`
      )
      .first()
      .getAttribute("href");
    await gotoAndWait(page, detailHref!, 30_000);
    await page.locator(".profile-tabs").waitFor();

    const tabs = page.locator(".profile-tabs .settings-tab");
    await expect(tabs.filter({ hasText: "Inspections" })).toHaveCount(0);
    await expect(tabs.filter({ hasText: "Service Requests" })).toHaveCount(0);
    await expect(tabs.filter({ hasText: "Service charges" })).toHaveCount(0);
    await expect(tabs.filter({ hasText: "Lease History" })).toHaveCount(1);
  });
});
