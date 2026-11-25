import { expect, test, type Page } from "@playwright/test";
import { loginAs } from "./helpers";

/** Opens a searchable select by its accessible name and picks an option (retried until hydrated). */
async function choose(page: Page, label: string, option: string) {
  await expect(async () => {
    await page.getByRole("button", { name: label, exact: true }).click();
    await expect(page.getByRole("listbox")).toBeVisible({ timeout: 1_000 });
  }).toPass();
  await page.getByLabel("جست‌وجو در گزینه‌ها").fill(option);
  await page.getByRole("option", { name: option }).first().click();
}

test.setTimeout(120_000);

test("job title → org tree → post → details popup", async ({ page }) => {
  const stamp = String(Date.now()).slice(-5);
  const title = `مدیر آزمون ${stamp}`;
  const root = `بنیاد آزمون ${stamp}`;
  const company = `شرکت آزمون ${stamp}`;

  await loginAs(page, "super_admin");
  await page.goto("/admin/positions");
  await expect(page.getByRole("heading", { name: "مشخصات شغل" })).toBeVisible();

  // 1. A foundation-wide job title in a seeded job family.
  await page.getByRole("link", { name: /عناوین شغلی/ }).click();
  await page.getByRole("link", { name: "عنوان شغلی جدید" }).click();
  await page.getByRole("textbox", { name: "عنوان شغل", exact: true }).fill(title);
  await choose(page, "گروه شغلی", "مالی");
  await choose(page, "سطح", "میانی");
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page).toHaveURL(/\/admin\/positions\/job-titles$/, { timeout: 30_000 });
  await page.getByRole("button", { name: title, exact: true }).click();
  await expect(page.getByRole("dialog").getByText("مالی · میانی")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "بستن" }).click();

  // 2. Org tree: a root holding and a company under it.
  await page.goto("/admin/positions/structure");
  await page.getByRole("link", { name: "واحد اصلی جدید" }).click();
  await page.getByRole("textbox", { name: "نام", exact: true }).fill(root);
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByRole("heading", { name: root, level: 2 })).toBeVisible({ timeout: 30_000 });

  // Under a holding the natural child (company) is preselected; it also carries a province.
  await page.getByRole("link", { name: "افزودن شرکت / سازمان" }).click();
  await expect(page.getByRole("button", { name: "نوع واحد", exact: true })).toContainText("شرکت / سازمان");
  await choose(page, "استان", "اصفهان");
  await page.getByRole("textbox", { name: "نام", exact: true }).fill(company);
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByRole("heading", { name: company, level: 2 })).toBeVisible({ timeout: 30_000 });
  await expect(
    page.getByRole("navigation", { name: "مسیر" }).getByRole("link", { name: root }),
  ).toBeVisible();

  // 3. A post (seat) for the title in the company, with capacity.
  await page.getByRole("link", { name: "پست جدید" }).click();
  await choose(page, "عنوان شغل", title);
  await page.getByRole("textbox", { name: "ظرفیت (تعداد نفر)" }).fill("۳");
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByRole("heading", { name: company, level: 2 })).toBeVisible({ timeout: 30_000 });

  // 4. Clicking the post's main column opens its details.
  await page.getByRole("button", { name: title, exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(`${root} / ${company}`).first()).toBeVisible();
  await expect(dialog.getByText("۳ نفر")).toBeVisible();
  await dialog.getByRole("button", { name: "بستن" }).click();

  // The tree shows both units; a company with a post cannot be deleted.
  await expect(
    page.getByRole("navigation", { name: "ساختار سازمانی" }).getByRole("link", { name: company }),
  ).toBeVisible();
  await page.getByRole("button", { name: `حذف «${company}»`, exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "حذف" }).click();
  await expect(page.getByText(/پست تعریف شده است/)).toBeVisible();
});

test("holding admin cannot open job specifications", async ({ page }) => {
  await loginAs(page, "holding_admin");
  await page.goto("/admin/positions/structure");
  await expect(page.getByRole("heading", { name: "دسترسی غیرمجاز" })).toBeVisible();
});
