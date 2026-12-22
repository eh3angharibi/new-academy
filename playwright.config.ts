import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";
import { testDatabaseUrl } from "./lib/test-database";

const PORT = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://127.0.0.1:${PORT}`;

/** E2E uses its own database: DATABASE_URL_TEST with the name suffixed by `_e2e`. */
export function e2eDatabaseUrl(): string {
  if (process.env.DATABASE_URL_E2E) return testDatabaseUrl(process.env.DATABASE_URL_E2E, "e2e");
  const u = new URL(testDatabaseUrl(process.env.DATABASE_URL_TEST, "test"));
  u.pathname = u.pathname.replace(/_test$/, "_e2e");
  return u.toString();
}

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  globalSetup: "./e2e/global-setup.ts",
  use: {
    baseURL,
    locale: "fa-IR",
    timezoneId: "Asia/Tehran",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /.*\.mobile\.spec\.ts/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /.*\.mobile\.spec\.ts/ },
  ],
  /**
   * A production build, not `next dev`: no first-visit compilation, so no timing flakes, and the
   * suite tests what is deployed. It builds into `.next/e2e` (its own distDir), so a developer's
   * `next dev` can keep running meanwhile (D-719).
   */
  webServer: {
    command: `npx next build && npx next start -H 127.0.0.1 -p ${PORT}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 600_000,
    env: {
      NEXT_DIST_DIR: ".next/e2e",
      // `.env` (loaded by dotenv above) says development; a build with that NODE_ENV breaks prerendering.
      NODE_ENV: "production",
      DATABASE_URL: e2eDatabaseUrl(),
      DATABASE_URL_E2E: e2eDatabaseUrl(),
      SMS_DRIVER: "console",
      SMS_LOGIN_DRIVER: "",
      SMSIR_API_KEY: "",
      UPLOAD_DIR: "./storage/e2e-uploads",
      NEXT_PUBLIC_SITE_URL: baseURL,
    },
  },
});
