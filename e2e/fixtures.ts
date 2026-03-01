/* eslint-disable react-hooks/rules-of-hooks */
import fs from "fs";
import path from "path";
import { test as base, expect, Page } from "@playwright/test";

// ---------------------------------------------------------------------------
// SESSION STORAGE FIXTURE
//
// Playwright's storageState does not capture or restore sessionStorage.
// (Official Playwright docs: "session storage is not persisted across page loads")
//
// This app stores Zustand auth state in sessionStorage under 'auth-storage'.
// Without it, Zustand sees client: null and the app redirects to /login.
//
// The documented fix is addInitScript() — it runs after the document is
// created but BEFORE any of its scripts execute. This guarantees auth-storage
// is present when Zustand initializes, regardless of React hydration timing.
//
// By putting this in a fixture, ALL spec files that import from './fixtures'
// automatically get the sessionStorage injection — no beforeEach needed.
// ---------------------------------------------------------------------------

const SESSION_FILE = path.join(__dirname, ".auth/session.json");

// Read the session file once at module load time (not per test).
// This is safe because the session is created by global-setup before any
// test runs, and the file doesn't change during the test run.
let ssEntries: { name: string; value: string }[] = [];
try {
  const session = JSON.parse(fs.readFileSync(SESSION_FILE, "utf-8"));
  ssEntries =
    session.origins?.find(
      (o: { origin: string }) => o.origin === "http://localhost:3000"
    )?.sessionStorage ?? [];
} catch {
  // File doesn't exist yet — global-setup will create it before tests run
}

// Extend Playwright's built-in 'test' with a custom 'page' fixture.
// The 'page' fixture wraps the default page and adds the init script.
// Every test that uses { page } from this file gets the injection for free.
export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    // addInitScript registers a script to run before any page JavaScript.
    // Playwright calls this script on every navigation within the test.
    await page.addInitScript((entries) => {
      for (const { name, value } of entries as {
        name: string;
        value: string;
      }[]) {
        sessionStorage.setItem(name, value);
      }
    }, ssEntries);

    // 'use' hands the page back to the test. Everything after use() runs
    // as teardown — nothing needed here.
    await use(page);
  },
});

// Re-export expect so spec files only need one import
export { expect };
