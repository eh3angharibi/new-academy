/**
 * The 1405 annual learning plan (macro targets + holding targets + one row per demo course) and
 * the demo learning paths, through the plan and path services (D-908..D-911); and a small helper
 * that takes a run through attendance → Likert scores → «ثبت نتایج».
 */
import { adminUser, app } from "../scenario/common";
import { COURSES, LID, NOTE, P, PATHS } from "./data";
import type { Ctx } from "./s1-org";

export async function planAndPaths(ctx: Ctx, famId: (f: "hr" | "fin") => string) {
  const db = await app();
  const user = await adminUser();
  const { planSchema, planItemSchema } = await import("../../modules/learning-plans/schema");
  const { planService, planItemService } = await import("../../modules/learning-plans/service");
  const { pathSchema } = await import("../../modules/learning-paths/schema");
  const { pathService } = await import("../../modules/learning-paths/service");

  // Holding targets: the foundation (holding of the demo seats) and one more real holding (read-only references).
  const foundation = await db.orgUnit.findFirstOrThrow({ where: { kind: "holding", parentId: null } });
  const another = await db.orgUnit.findFirst({ where: { kind: "holding", parentId: foundation.id }, orderBy: { name: "asc" } });
  const plan = await planService.create(user, planSchema.parse({
    year: 1405, title: `${P} — برنامه‌ی آموزشی سال ۱۴۰۵ (نمایشی)`, status: "approved", approvedAt: "1405/01/20",
    approvalRef: `${P} — مصوبه‌ی نمایشی شورا (${NOTE})`, targetHoursPerPerson: 40, targetParticipationPercent: 80,
    budget: 2_000_000_000, description: NOTE,
    targets: [
      { orgUnitId: foundation.id, targetHoursPerPerson: 40, targetParticipationPercent: 80 },
      ...(another ? [{ orgUnitId: another.id, targetHoursPerPerson: 30, targetParticipationPercent: 70 }] : []),
    ],
  }));
  ctx.plan = plan.id;
  for (const c of COURSES) {
    const r = await planItemService.create(user, planItemSchema.parse({
      planId: plan.id, courseId: ctx[`course:${c.key}`], quarter: c.quarter, plannedRuns: 1, plannedParticipants: c.people,
      plannedBudget: c.budget, priority: c.origin === "gap" ? "high" : "normal", origin: c.origin, note: NOTE,
    }));
    ctx[`planItem:${c.key}`] = r.id;
  }
  for (const p of PATHS) {
    const r = await pathService.create(user, pathSchema.parse({
      name: p.name, familyId: famId(p.family), levels: [p.level], description: NOTE,
      steps: p.steps.map(([k, stage, isRequired]) => ({ courseId: ctx[`course:${k}`], stage, isRequired })),
    }));
    ctx[`path:${p.key}`] = r.id;
  }
  void LID;
}

/** Attendance (everyone present unless listed), one Likert score per person, then results. */
export async function finishRun(runId: string, scores: Record<string, number>, absentSecond: Record<string, true>) {
  const user = await adminUser();
  const R = await import("../../modules/learning-runs/schema");
  const { getRunDto } = await import("../../modules/learning-runs/service");
  const E = await import("../../modules/learning-runs/enrollments");
  const dto = (await getRunDto(runId))!;
  const list = await E.listEnrollments(runId);
  await E.saveAttendance(runId, R.attendanceSchema.parse({
    cells: list.flatMap((e) => dto.sessions.map((s, i) => ({ enrollmentId: e.id, sessionId: s.id, status: absentSecond[e.person.id] && i === 1 ? "absent" : "present" }))),
  }));
  await E.saveScores(runId, R.scoresSchema.parse({ cells: list.map((e) => ({ enrollmentId: e.id, key: "c2", value: scores[e.person.id] ?? 4 })) }));
  await E.finishRun(runId, user);
}
