import type { PrismaClient } from "../../generated/prisma/client";

/** The six quality criteria of the spec (each 0..10, all respondents), D-809. */
export const CENTER_REVIEW_CRITERIA = [
  "وضوح تعریف شایستگی‌ها",
  "فرصت مشاهده‌ی رفتار شرکت‌کنندگان",
  "کفایت زمان تمرین‌ها",
  "مسائل فنی و محیطی برگزاری",
  "وضوح فرم‌های نمره‌دهی",
  "سایر موارد برگزاری",
] as const;

/** Created only when no criterion exists, so the admin's own edits are never overwritten. */
export async function seedCenterReviewCriteria(db: PrismaClient) {
  if (await db.centerReviewCriterion.count()) return;
  await db.centerReviewCriterion.createMany({
    data: CENTER_REVIEW_CRITERIA.map((title, i) => ({ title, maxScore: 10, sortOrder: i + 1 })),
  });
}
