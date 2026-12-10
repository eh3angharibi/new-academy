import "server-only";
import { logAdminChange } from "@/lib/audit";
import type { CurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { round, toPersianDigits } from "@/lib/normalize";
import { fullName } from "@/lib/utils";
import type { FeedbackReport, FeedbackValues, MyFeedbackDto } from "./schema";
import { processAnswersSchema } from "./schema";

/** The account's own current opinion (D-1707: one per account, changeable). */
export async function myFeedback(userId: string): Promise<MyFeedbackDto> {
  const f = await db.systemFeedback.findUnique({ where: { userId } });
  return f
    ? {
        rating: f.rating,
        comment: f.comment,
        answers: processAnswersSchema.parse(f.answers),
        updatedAt: f.updatedAt.toISOString(),
      }
    : null;
}

export async function saveMyFeedback(user: CurrentUser, v: FeedbackValues) {
  const f = await db.systemFeedback.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...v },
    update: v,
  });
  await logAdminChange({
    actor: user,
    action: f.createdAt.getTime() === f.updatedAt.getTime() ? "create" : "update",
    resource: "system_feedback",
    resourceId: f.id,
    summary: `ثبت نظر درباره‌ی سامانه (${toPersianDigits(v.rating)} از ۵)`,
  });
}

/** The management report (admin.system_feedback only): totals and every opinion with its author. */
export async function feedbackReport(): Promise<FeedbackReport> {
  const rows = await db.systemFeedback.findMany({
    include: {
      user: { select: { firstName: true, lastName: true, mobile: true, role: { select: { name: true } } } },
    },
    orderBy: { updatedAt: "desc" },
  });
  const distribution = [0, 0, 0, 0, 0];
  for (const r of rows) distribution[r.rating - 1]! += 1;
  return {
    count: rows.length,
    average: rows.length ? round(rows.reduce((s, r) => s + r.rating, 0) / rows.length, 1) : null,
    distribution,
    rows: rows.map((r) => ({
      id: r.id,
      fullName: fullName(r.user),
      mobile: r.user.mobile,
      roleName: r.user.role.name,
      rating: r.rating,
      comment: r.comment,
      answers: processAnswersSchema.parse(r.answers),
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })),
  };
}
