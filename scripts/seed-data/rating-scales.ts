import type { PrismaClient } from "../../generated/prisma/client";

/**
 * The default rating scale (D-801): four bands matching the old app's level names. Created only
 * when no scale exists yet, so the admin's own edits are never overwritten.
 */
export async function seedRatingScales(db: PrismaClient) {
  if (await db.ratingScale.count()) return;
  await db.ratingScale.create({
    data: {
      name: "مقیاس چهارسطحی",
      description: "مقیاس پیش‌فرض شایستگی‌ها",
      isDefault: true,
      levels: {
        create: [
          { title: "مقدماتی", minScore: 0, sortOrder: 1 },
          { title: "متوسط", minScore: 40, sortOrder: 2 },
          { title: "پیشرفته", minScore: 60, sortOrder: 3 },
          { title: "خبره", minScore: 80, sortOrder: 4 },
        ],
      },
    },
  });
}
