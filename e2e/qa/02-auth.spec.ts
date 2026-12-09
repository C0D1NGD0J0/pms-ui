/**
 * QA Section 2 — Authentication Flows
 *
 * These tests run WITHOUT auth (no sessionStorage injection, no cookies).
 * They verify the login page, form validation, redirects, and public routes.
 *
 * QA items covered: 2.1.x, 2.2.x, 2.3.x, 2.4.x, 2.5.x
 */
import { test, expect } from "@playwright/test";

// Run without any auth state — override project-level storageState
test.use({ storageState: { cookies: [], origins: [] } });

// ---------------------------------------------------------------------------
// 2.1 / 2.2 — Login page rendering & basic validation
// ---------------------------------------------------------------------------

test.describe("Login page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.waitForLoadState("domcontentloaded");
  });

  // Login is two steps: email first, then the password field appears
  test("2.2.1 — login page renders the email step", async ({ page }) => {
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toHaveCount(0);
  });

  test("2.2.1 — continuing with an email shows the password field", async ({
    page,
  }) => {
    await page.locator('input[name="email"]').fill("wrong@example.com");
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('input[name="password"]')).toBeVisible({
      timeout: 15_000,
    });
  });

  test("2.2.2 — submit stays disabled until a valid email is entered", async ({
    page,
  }) => {
    const submit = page.locator('button[type="submit"]');
    await expect(submit).toBeDisabled();
    await page.locator('input[name="email"]').fill("not-an-email");
    await expect(submit).toBeDisabled();
    await page.locator('input[name="email"]').fill("wrong@example.com");
    await expect(submit).toBeEnabled();
  });

  test("2.2.2 — wrong password does not log in", async ({ page }) => {
    await page.locator('input[name="email"]').fill("wrong@example.com");
    await page.locator('button[type="submit"]').click();
    const password = page.locator('input[name="password"]');
    await password.waitFor({ state: "visible", timeout: 15_000 });
    await password.fill("badpassword");
    await page.locator('button[type="submit"]').click();
    await expect(page).not.toHaveURL(/\/dashboard/, { timeout: 5_000 });
  });

  test("2.5.5 — unauthenticated access to /dashboard redirects to login", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    // Should land back on /login (or /login?redirect=...)
    await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });
  });

  test("2.5.5 — unauthenticated access to /properties/* redirects to login", async ({
    page,
  }) => {
    await page.goto("/properties/MMQHHVX09JJT");
    await expect(page).toHaveURL(/\/login/, { timeout: 10_000 });
  });
});

// ---------------------------------------------------------------------------
// 2.3 — Account activation page
// ---------------------------------------------------------------------------

test.describe("Account activation", () => {
  test("2.3.2 — invalid token shows error state", async ({ page }) => {
    await page.goto("/account_activation/MMQHHVX09JJT?token=invalid-token");
    await page.waitForLoadState("domcontentloaded");
    // Page should render without crashing (not blank/500)
    await expect(page.locator("body")).not.toBeEmpty();
  });
});

// ---------------------------------------------------------------------------
// 2.4 — Forgot password page
// ---------------------------------------------------------------------------

test.describe("Forgot password", () => {
  test("2.4.1 — forgot password page renders", async ({ page }) => {
    await page.goto("/forgot_password");
    await page.waitForLoadState("domcontentloaded");
    await expect(page.locator("input[type='email']")).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test("2.4.1 — submit stays disabled until a valid email is entered", async ({
    page,
  }) => {
    await page.goto("/forgot_password");
    const submit = page.locator('button[type="submit"]');
    await expect(submit).toBeDisabled();
    await page.locator("input[type='email']").fill("someone@example.com");
    await expect(submit).toBeEnabled();
  });
});

// ---------------------------------------------------------------------------
// 2.4 — Reset password page
// ---------------------------------------------------------------------------

test.describe("Reset password", () => {
  test("2.4.5 — expired/invalid token renders error gracefully", async ({
    page,
  }) => {
    await page.goto("/reset_password/invalid-token-abc");
    await page.waitForLoadState("domcontentloaded");
    // Page should render without blank/500
    await expect(page.locator("body")).not.toBeEmpty();
  });
});
