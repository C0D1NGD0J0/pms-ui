import fs from "fs";
import path from "path";
import { test as setup, expect } from "@playwright/test";
import {
  SESSION_FILES,
  getCredentials,
  loginThroughUi,
  saveSession,
} from "./auth";

// Logs each role in once and saves the session; specs reuse it through fixtures.ts.
// Tenant and vendor sessions are only created when their credentials are set
// (E2E_TENANT_EMAIL / E2E_VENDOR_EMAIL); the portal specs skip without them.

// Projects load their storageState file before a spec can skip, so it must exist
function writeEmptySession(file: string) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ cookies: [], origins: [] }));
}

setup("authenticate admin", async ({ page }) => {
  await loginThroughUi(page, getCredentials("admin")!);
  await expect(page.locator(".admin-dashboard").first()).toBeVisible({
    timeout: 20_000,
  });
  await saveSession(page, SESSION_FILES.admin);
});

setup("authenticate tenant", async ({ page }) => {
  const credentials = getCredentials("tenant");
  if (!credentials) writeEmptySession(SESSION_FILES.tenant);
  setup.skip(!credentials, "E2E_TENANT_EMAIL not set");

  await loginThroughUi(page, credentials!);
  await expect(page.locator(".tenant-portal-dashboard").first()).toBeVisible({
    timeout: 20_000,
  });
  await saveSession(page, SESSION_FILES.tenant);
});

setup("authenticate vendor", async ({ page }) => {
  const credentials = getCredentials("vendor");
  if (!credentials) writeEmptySession(SESSION_FILES.vendor);
  setup.skip(!credentials, "E2E_VENDOR_EMAIL not set");

  await loginThroughUi(page, credentials!);
  await expect(page.locator(".vendor-portal-dashboard").first()).toBeVisible({
    timeout: 20_000,
  });
  await saveSession(page, SESSION_FILES.vendor);
});
