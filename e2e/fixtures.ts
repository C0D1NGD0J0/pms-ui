/* eslint-disable react-hooks/rules-of-hooks */
import { test as base, expect, Page } from "@playwright/test";
import { TOUR_REGISTRY } from "../src/tours/registry";
import { SESSION_FILES, readSessionStorage } from "./auth";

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
// Projects pick whose session via the `sessionFile` option (playwright.config.ts).
// ---------------------------------------------------------------------------

// Product tours overlay the page on first visit and cover the elements tests look for.
// Mark every tour completed the way src/tours/constants.ts stores it (tourStorage, "pms" namespace).
const completedTourKeys = TOUR_REGISTRY.map(
  (tour) => `pms:tour:${tour.id}:v${tour.version}:completed`
);

/** Adds the tour suppression to any page, including ones from extra browser contexts. */
export async function hideProductTours(page: Page): Promise<void> {
  await page.addInitScript((tourKeys) => {
    for (const key of tourKeys as string[]) {
      localStorage.setItem(key, JSON.stringify({ value: true }));
    }
  }, completedTourKeys);
}

export const test = base.extend<{ page: Page; sessionFile: string }>({
  sessionFile: [SESSION_FILES.admin, { option: true }],

  page: async ({ page, sessionFile }, use) => {
    // Runs before any page JavaScript, on every navigation within the test
    await page.addInitScript((entries) => {
      for (const { name, value } of entries as {
        name: string;
        value: string;
      }[]) {
        sessionStorage.setItem(name, value);
      }
    }, readSessionStorage(sessionFile));

    await hideProductTours(page);

    await use(page);
  },
});

// Re-export expect so spec files only need one import
export { expect };
