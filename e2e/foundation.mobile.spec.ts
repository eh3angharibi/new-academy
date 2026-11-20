import { expect, test } from "@playwright/test";

test("home page has no horizontal scroll on phones", async ({ page }) => {
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(page.getByRole("link", { name: /پنل مدیریت/ })).toBeVisible();
});
