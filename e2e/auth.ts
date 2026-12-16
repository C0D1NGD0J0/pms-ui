import fs from "fs";
import path from "path";
import { Page } from "@playwright/test";

export const BASE_URL = "http://localhost:3000";
export const AUTH_DIR = path.join(__dirname, ".auth");

export const SESSION_FILES = {
  admin: path.join(AUTH_DIR, "session.json"),
  tenant: path.join(AUTH_DIR, "tenant.json"),
  vendor: path.join(AUTH_DIR, "vendor.json"),
};

export interface Credentials {
  email: string;
  password: string;
}

/**
 * CI logs in as the accounts created by pms-api's `npm run seed:e2e`.
 * Locally the admin falls back to the dev account; tenant/vendor are optional.
 */
export function getCredentials(
  role: "admin" | "tenant" | "vendor"
): Credentials | null {
  const password = process.env.E2E_USER_PASSWORD;
  const emailByRole = {
    admin: process.env.E2E_USER_EMAIL,
    tenant: process.env.E2E_TENANT_EMAIL,
    vendor: process.env.E2E_VENDOR_EMAIL,
  };
  const email = emailByRole[role];
  if (email && password) return { email, password };

  if (role !== "admin") return null;
  if (process.env.CI) {
    throw new Error("E2E_USER_EMAIL and E2E_USER_PASSWORD must be set in CI");
  }
  return { email: "wayne@example.com", password: "Password" };
}

/**
 * Logs in through the two-step login form (email, then password) and waits
 * until the app has written its auth state to sessionStorage.
 */
export async function loginThroughUi(
  page: Page,
  { email, password }: Credentials
): Promise<void> {
  await page.goto("/login");
  await page.waitForLoadState("domcontentloaded");

  await page.locator('input[name="email"]').fill(email);
  await page.locator('button[type="submit"]').click();

  const passwordInput = page.locator('input[name="password"]');
  await passwordInput.waitFor({ state: "visible", timeout: 15_000 });
  await passwordInput.fill(password);
  await page.locator('button[type="submit"]').click();

  // Multi-account users get a "Select Client" modal (SelectClientAccountModal)
  const selectClientButton = page.locator('button:has-text("Select Client")');
  try {
    await selectClientButton.waitFor({ state: "visible", timeout: 5_000 });
    await page.locator(".account-radio-option").first().click();
    await selectClientButton.click();
  } catch {
    // Single-account user — already redirecting
  }

  await page.waitForURL("**dashboard**", { timeout: 30_000 });
  await page.waitForFunction(
    () => sessionStorage.getItem("auth-storage") !== null,
    { timeout: 10_000 }
  );
}

/**
 * Writes cookies, localStorage and sessionStorage to a Playwright storageState
 * file. page.context().storageState() drops sessionStorage, where the app keeps
 * its auth state (Zustand "auth-storage"), so the file is built by hand and
 * fixtures.ts injects the sessionStorage part on every page load.
 */
export async function saveSession(page: Page, file: string): Promise<void> {
  const readStorage = (kind: "localStorage" | "sessionStorage") =>
    page.evaluate((storageKind) => {
      const storage = window[storageKind];
      const entries: { name: string; value: string }[] = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i)!;
        entries.push({ name: key, value: storage.getItem(key)! });
      }
      return entries;
    }, kind);

  const storageState = {
    cookies: await page.context().cookies(),
    origins: [
      {
        origin: BASE_URL,
        localStorage: await readStorage("localStorage"),
        sessionStorage: await readStorage("sessionStorage"),
      },
    ],
  };

  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(storageState, null, 2));
}

/** sessionStorage entries saved by saveSession(), or [] if the file is missing. */
export function readSessionStorage(
  file: string
): { name: string; value: string }[] {
  try {
    const session = JSON.parse(fs.readFileSync(file, "utf-8"));
    return (
      session.origins?.find((o: { origin: string }) => o.origin === BASE_URL)
        ?.sessionStorage ?? []
    );
  } catch {
    return [];
  }
}
