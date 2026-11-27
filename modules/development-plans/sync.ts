import "server-only";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { recordPersonEvent } from "@/modules/person-events/service";
import { planStatusOf, type PlanStatus } from "./kinds";
import { statusFromEnrollment } from "./rules";

const titleOf = (i: { competency: { name: string } }, status: PlanStatus, run: string) => {
  const what = `آیتم برنامه‌ی توسعه‌ی «${i.competency.name}»`;
  if (status === "done") return `${what} با قبولی در «${run}» انجام شد`;
  if (status === "in_progress") return `${what} در حال اجراست (ثبت‌نام در «${run}»)`;
  return `${what} دوباره در انتظار اجراست («${run}» بدون قبولی)`;
};

/**
 * Moves IDP items linked to these enrollments to the status their enrollment implies and writes a
 * «برنامه‌ی توسعه» event for each change. Like the timeline, it logs and never throws: the
 * enrollment change it follows is already saved.
 */
export async function syncPlanItems(enrollmentIds: string[], actorId: string | null) {
  if (!enrollmentIds.length) return;
  try {
    const items = await db.developmentPlanItem.findMany({
      where: { enrollmentId: { in: enrollmentIds }, status: { in: ["approved", "in_progress", "done"] } },
      include: {
        competency: { select: { name: true } },
        enrollment: { select: { status: true, run: { select: { title: true, course: { select: { title: true } } } } } },
      },
    });
    for (const i of items) {
      if (!i.enrollment) continue;
      const next = statusFromEnrollment(i.enrollment.status);
      if (next === i.status) continue;
      await db.developmentPlanItem.update({
        where: { id: i.id },
        data: { status: next, doneAt: next === "done" ? new Date() : null },
      });
      const run = `${i.enrollment.run.course.title} — ${i.enrollment.run.title}`;
      await recordPersonEvent({
        personId: i.personId,
        kind: "development_plan_status",
        occurredAt: new Date(),
        title: titleOf(i, next, run),
        detail: `وضعیت: ${planStatusOf(next).label}`,
        refType: "development_plan_item",
        refId: i.id,
        actorId,
      });
    }
  } catch (e) {
    logger.error("development_plan.sync_failed", e);
  }
}

/** Before an enrollment is deleted: its items go back to approved (the link is cleared by the FK). */
export async function detachPlanItems(enrollmentId: string, actorId: string | null) {
  try {
    const items = await db.developmentPlanItem.findMany({
      where: { enrollmentId, status: { in: ["in_progress", "done"] } },
      include: { competency: { select: { name: true } } },
    });
    for (const i of items) {
      await db.developmentPlanItem.update({ where: { id: i.id }, data: { status: "approved", doneAt: null } });
      await recordPersonEvent({
        personId: i.personId,
        kind: "development_plan_status",
        occurredAt: new Date(),
        title: `ثبت‌نام آیتم برنامه‌ی توسعه‌ی «${i.competency.name}» حذف شد؛ دوباره در انتظار اجراست`,
        detail: `وضعیت: ${planStatusOf("approved").label}`,
        refType: "development_plan_item",
        refId: i.id,
        actorId,
      });
    }
  } catch (e) {
    logger.error("development_plan.detach_failed", e);
  }
}
