import fs from "fs";
import path from "path";
import { test as setup, expect } from "@playwright/test";

const SESSION_FILE = path.join(__dirname, ".auth/session.json");

setup("authenticate", async ({ page }) => {
  await page.goto("/login");
  await page.waitForLoadState("domcontentloaded");

  // Step 1: Enter email and submit
  await page.locator('input[name="email"]').fill("wayne@example.com");
  await page.locator('button[type="submit"]').click();

  // Step 2: Wait for password field and fill credentials
  await page
    .locator('input[name="password"]')
    .waitFor({ state: "visible", timeout: 15000 });
  await page.locator('input[name="password"]').fill("Password");
  await page.locator('button[type="submit"]').click();

  // Handle multi-account modal if it appears.
  // The confirm button text is "Select Client" (SelectClientAccountModal component).
  const modalConfirmBtn = page.locator('button:has-text("Select Client")');
  try {
    await modalConfirmBtn.waitFor({ state: "visible", timeout: 5000 });
    await page.locator(".account-radio-option").first().click();
    await modalConfirmBtn.click();
  } catch {
    // Single-account user — no modal, already redirecting
  }

  await page.waitForURL("**dashboard**", { timeout: 30000 });
  await expect(page.locator(".admin-dashboard").first()).toBeVisible({
    timeout: 20000,
  });

  // Wait for Zustand to write auth state to sessionStorage.
  // auth-storage key = { state: { client: { cuid, displayName } } }
  await page.waitForFunction(
    () => sessionStorage.getItem("auth-storage") !== null,
    { timeout: 5000 }
  );

  // -------------------------------------------------------------------------
  // WHY MANUAL BUILD?
  //
  // page.context().storageState() captures cookies reliably but silently
  // drops sessionStorage in Next.js App Router (origins array = []).
  // Without auth-storage in sessionStorage, Zustand reads client: null
  // on load and the app client-side redirects to /login on every test.
  //
  // Fix: read cookies, sessionStorage, and localStorage directly from the
  // browser and write the JSON file ourselves in the exact format Playwright
  // expects. This guarantees auth-storage is present for every test.
  // -------------------------------------------------------------------------

  const cookies = await page.context().cookies();

  const sessionStorageEntries = await page.evaluate(() => {
    const entries: { name: string; value: string }[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i)!;
      entries.push({ name: key, value: sessionStorage.getItem(key)! });
    }
    return entries;
  });

  const localStorageEntries = await page.evaluate(() => {
    const entries: { name: string; value: string }[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)!;
      entries.push({ name: key, value: localStorage.getItem(key)! });
    }
    return entries;
  });

  const storageState = {
    cookies,
    origins: [
      {
        origin: "http://localhost:3000",
        localStorage: localStorageEntries,
        sessionStorage: sessionStorageEntries,
      },
    ],
  };

  fs.mkdirSync(path.dirname(SESSION_FILE), { recursive: true });
  fs.writeFileSync(SESSION_FILE, JSON.stringify(storageState, null, 2));

  console.log("✅ Auth session saved:", SESSION_FILE);
  console.log(
    "🍪 cookies:",
    cookies.map((c) => c.name)
  );
  console.log(
    "📦 sessionStorage:",
    sessionStorageEntries.map((e) => e.name)
  );
});
