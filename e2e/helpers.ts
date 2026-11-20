import { expect, type Page } from "@playwright/test";
import { DEMO_PASSWORD, demoUser, type DemoRole } from "../scripts/seed-data/demo-users";

/** Signs in through the real login form as one of the seeded demo users. */
export async function loginAs(page: Page, role: DemoRole, next?: string) {
  await page.goto(next ? `/auth/login?next=${encodeURIComponent(next)}` : "/auth/login");
  await page.getByLabel("شماره موبایل").fill(demoUser(role).mobile);
  await page.getByLabel("رمز عبور").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "ورود", exact: true }).click();
  await expect(
    page.getByTestId("current-user").or(page.getByRole("navigation", { name: "انتخاب پنل" })),
  ).toBeVisible();
}
