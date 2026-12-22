import { expect, type Cookie, type Page } from "@playwright/test";
import { Client } from "pg";
import { hashOtpCode } from "../modules/auth/otp-hash";
import { e2eDatabaseUrl } from "../playwright.config";
import { DEMO_PASSWORD, demoUser, type DemoRole } from "../scripts/seed-data/demo-users";

const AUTH_COOKIE = "gv_auth_token";

/**
 * Session cookie per role for this worker. Reusing it keeps the suite under the login rate limit
 * (10 attempts / 5 min per user); an invalid cookie falls back to the real login form.
 */
const sessions = new Map<DemoRole, { cookie: Cookie; landing: string }>();

const signedIn = (page: Page) =>
  page.getByTestId("current-user").or(page.getByRole("navigation", { name: "انتخاب پنل" }));

/** Signs in as one of the seeded demo users (through the real login form the first time). */
export async function loginAs(page: Page, role: DemoRole, next?: string) {
  const cached = sessions.get(role);
  if (cached && !next) {
    // Back to where the real login sent this role (its panel, or the chooser «/»).
    await page.context().addCookies([cached.cookie]);
    await page.goto(cached.landing);
    if (
      await signedIn(page)
        .isVisible({ timeout: 5_000 })
        .catch(() => false)
    )
      return;
    await page.context().clearCookies();
    sessions.delete(role);
  }
  await page.goto(next ? `/auth/login?next=${encodeURIComponent(next)}` : "/auth/login");
  await page.getByLabel("شماره موبایل").fill(demoUser(role).mobile);
  await page.getByLabel("رمز عبور").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "ورود", exact: true }).click();
  await expect(signedIn(page)).toBeVisible();
  const cookie = (await page.context().cookies()).find((c) => c.name === AUTH_COOKIE);
  // A login with `next` lands on `next`, not on the role's own landing page: don't cache it.
  if (cookie && !next) sessions.set(role, { cookie, landing: new URL(page.url()).pathname });
}

/** Opens a searchable select by its accessible name and picks an option (retried until hydrated). */
export async function choose(page: Page, label: string, option: string | RegExp) {
  await expect(async () => {
    await page.getByRole("button", { name: label, exact: true }).click();
    await expect(page.getByRole("listbox")).toBeVisible({ timeout: 1_000 });
  }).toPass();
  await page.getByRole("option", { name: option }).first().click();
}

/**
 * Replaces the latest one-time code sent to `mobile` with `code` in the E2E database. The
 * production build never returns codes (D-719), so tests plant a known one and type it like a user.
 */
export async function plantOtpCode(mobile: string, code: string) {
  const db = new Client({ connectionString: e2eDatabaseUrl() });
  await db.connect();
  try {
    await expect
      .poll(async () => {
        const res = await db.query(
          `UPDATE otps SET code_hash = $1
            WHERE id = (SELECT id FROM otps WHERE phone = $2 AND code_hash <> '' ORDER BY created_at DESC LIMIT 1)`,
          [hashOtpCode(code), mobile],
        );
        return res.rowCount;
      })
      .toBe(1);
  } finally {
    await db.end();
  }
}
