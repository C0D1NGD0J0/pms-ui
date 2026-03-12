import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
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
      use: {
        ...devices["Desktop Chrome"],
        storageState: "e2e/.auth/session.json",
      },
    },
  ],

  webServer: {
    timeout: 120 * 1000,
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
  },
});
