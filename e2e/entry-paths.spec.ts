import { expect, test } from "@playwright/test";
import { choose, loginAs } from "./helpers";

test.setTimeout(120_000);

test("admin defines an entry path with kind and target family; it is offered only for matching seats", async ({
  page,
}) => {
  const stamp = String(Date.now()).slice(-5);
  const name = `طرح استعدادیابی آزمایشی ${stamp}`;
  await loginAs(page, "super_admin");
  await page.goto("/admin");

  const menu = page.getByRole("navigation", { name: "منوی اصلی" });
  await menu.getByText("هسته اصلی سامانه").click();
  await menu.getByRole("link", { name: "نحوه‌های ورود به مرکز" }).click();
  await expect(page.getByRole("heading", { name: "نحوه‌های ورود به مرکز" })).toBeVisible();

  await page.getByRole("link", { name: "نحوه‌ی ورود جدید" }).click();
  await page.getByLabel(/^نام\s*\*?$/).fill(name);
  await choose(page, "نوع ورود", "استعدادیابی");
  await expect(page.getByText("طرح‌های شناسایی استعداد")).toBeVisible();
  await choose(page, "گروه‌های شغلی هدف", "مالی");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page).toHaveURL(/\/admin\/hr\/entry-paths$/, { timeout: 30_000 });

  // Same name again (spacing differs) is a duplicate.
  await page.getByRole("link", { name: "نحوه‌ی ورود جدید" }).click();
  await page.getByLabel(/^نام\s*\*?$/).fill(` ${name} `);
  await choose(page, "نوع ورود", "انتصابات");
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByText("این مقدار تکراری است")).toBeVisible();

  // The kind tab filters, and the name opens the details popup.
  await page.goto("/admin/hr/entry-paths?kind=talent");
  await page.getByRole("button", { name, exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("استعدادیابی").first()).toBeVisible();
  await expect(dialog.getByText("مالی", { exact: true })).toBeVisible();
  await expect(dialog.getByText("هنوز انتصابی با این نحوه‌ی ورود ثبت نشده است.")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.goto("/admin/hr/entry-paths?kind=development");
  await expect(page.getByRole("button", { name, exact: true })).toHaveCount(0);

  // A legal-family seat does not offer the finance-only path.
  const api = page.request;
  const families = (await (await api.get("/api/admin/job-families")).json()).items as {
    id: string;
    name: string;
  }[];
  const legal = families.find((f) => f.name === "حقوقی")!.id;
  const titleRes = await api.post("/api/admin/job-titles", {
    data: { name: `مدیر حقوقی ${stamp}`, familyId: legal, level: 2 },
  });
  const unitRes = await api.post("/api/admin/org-units", {
    data: { kind: "company", name: `شرکت ورود ${stamp}` },
  });
  await api.post("/api/admin/work-posts", {
    data: {
      orgUnitId: (await unitRes.json()).item.id,
      jobTitleId: (await titleRes.json()).item.id,
      capacity: 1,
    },
  });
  await page.goto("/admin/hr/assignments/new");
  await choose(page, "واحد سازمانی", `شرکت ورود ${stamp}`);
  await choose(page, "پست (صندلی)", new RegExp(`مدیر حقوقی ${stamp}`));
  await page.getByRole("button", { name: "نحوه‌ی ورود به مرکز", exact: true }).click();
  await expect(page.getByRole("listbox")).toBeVisible();
  await expect(page.getByRole("option", { name: new RegExp(name) })).toHaveCount(0);
  await page.keyboard.press("Escape");

  // Edit → inactive, then delete from its page.
  await page.goto("/admin/hr/entry-paths");
  await page.getByRole("link", { name: `ویرایش نحوه‌ی ورود «${name}»` }).click();
  await page.getByLabel("برای انتخاب‌های جدید در دسترس باشد").uncheck();
  await page.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("غیرفعال").first()).toBeVisible();
  // Retried until hydrated: the page was just rendered by the redirect after saving.
  await expect(async () => {
    await page.getByRole("button", { name: `حذف نحوه‌ی ورود «${name}»` }).click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 1_000 });
  }).toPass();
  await page.getByRole("dialog").getByRole("button", { name: "حذف", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/hr\/entry-paths$/, { timeout: 30_000 });
  await expect(page.getByRole("button", { name, exact: true })).toHaveCount(0);
});
