import { defineConfig, devices } from "@playwright/test";

import { SESSION_FILES } from "./e2e/auth";

// Specs that need a tenant or vendor session run in their own project
const TENANT_SPECS = /(13-tenant-portal|tenant-flows)\.spec\.ts/;
const VENDOR_SPECS = /14-vendor-portal\.spec\.ts/;
// Screenshot baselines are macOS-only and need the local dev data, so CI skips them
const CI_IGNORED = process.env.CI ? ["**/regression/**"] : [];

// `sessionFile` is the fixtures.ts option that picks whose sessionStorage is injected
export default defineConfig<{ sessionFile: string }>({
  workers: 1,
  reporter: [["html", { outputFolder: "./e2e/report" }]],
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  outputDir: "./e2e/results",
  retries: process.env.CI ? 2 : 0,
  use: {
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    baseURL: "http://localhost:3000",
  },

  projects: [
    {
      name: "setup",
      testMatch: /global-setup\.ts/,
    },
    {
      name: "chromium",
      dependencies: ["setup"],
      // A project's testIgnore replaces the top-level one, so CI_IGNORED lives here
      testIgnore: [TENANT_SPECS, VENDOR_SPECS, ...CI_IGNORED],
      use: {
        ...devices["Desktop Chrome"],
        storageState: SESSION_FILES.admin,
      },
    },
    {
      name: "tenant",
      dependencies: ["setup"],
      testMatch: TENANT_SPECS,
      use: {
        ...devices["Desktop Chrome"],
        storageState: SESSION_FILES.tenant,
        sessionFile: SESSION_FILES.tenant,
      },
    },
    {
      name: "vendor",
      dependencies: ["setup"],
      testMatch: VENDOR_SPECS,
      use: {
        ...devices["Desktop Chrome"],
        storageState: SESSION_FILES.vendor,
        sessionFile: SESSION_FILES.vendor,
      },
    },
  ],

  webServer: {
    timeout: 120 * 1000,
    // CI builds first (nightly.yml); dev mode compiles each page on first visit and times tests out
    command: process.env.CI ? "npm run start" : "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
  },
});
