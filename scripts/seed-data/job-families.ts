import type { PrismaClient } from "../../generated/prisma/client";

/** The 21 job families of the bylaws («نظام جامع توسعه مدیریت», 3-1), in their listed order. */
export const JOB_FAMILIES = [
  "مدیریت عامل",
  "برنامه‌ریزی",
  "حقوقی",
  "مالی",
  "پروژه",
  "توسعه منابع انسانی",
  "پژوهش و فناوری",
  "HSE (ایمنی، بهداشت و محیط زیست)",
  "کنترل و تضمین کیفیت",
  "تأمین سرمایه و سرمایه‌گذاری",
  "تولید، عملیات و بهره‌برداری",
  "روابط عمومی",
  "فناوری اطلاعات",
  "امور فنی",
  "مسئولیت اجتماعی و محرومیت‌زدایی",
  "بازرگانی و فروش",
  "املاک و مستغلات",
  "تأمین، تدارکات و دارایی‌های فیزیکی",
  "دفاتر",
  "اعضای هیئت مدیره",
  "اعضای کمیسیون‌های مناقصات",
];

/** Adds the families only while the table is empty, so admin edits are never undone. */
export async function seedJobFamilies(db: PrismaClient) {
  if ((await db.jobFamily.count()) > 0) return;
  await db.jobFamily.createMany({
    data: JOB_FAMILIES.map((name, i) => ({ name, sortOrder: (i + 1) * 10 })),
  });
}
