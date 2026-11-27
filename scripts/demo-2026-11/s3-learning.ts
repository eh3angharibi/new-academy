/**
 * Stage 3 — learning from احسان's gaps (engine → IDP → enrolment → attendance → results) and the
 * appointment centre's finance. Every recommendation comes from the real engine (`gapNeeds`).
 */
import { adminUser, app } from "../scenario/common";
import { COURSES, FIN, HR, LID, NOTE, P } from "./data";
import { finishRun as finish, planAndPaths } from "./s3b-plan";
import { candidateOf } from "./s2-centres";
import { personId, type Ctx } from "./s1-org";

export async function stage3(ctx: Ctx, log: (s: string) => void) {
  const db = await app();
  const user = await adminUser();
  const { learningCourseSchema } = await import("../../modules/learning-courses/schema");
  const { learningCourseService } = await import("../../modules/learning-courses/service");
  const R = await import("../../modules/learning-runs/schema");
  const { runService, saveSessions, getRunDto } = await import("../../modules/learning-runs/service");
  const E = await import("../../modules/learning-runs/enrollments");
  const { gapNeeds, createPlanItem, changePlanStatus, enrollFromPlan } = await import("../../modules/development-plans/service");
  const D = await import("../../modules/development-plans/schema");
  const { contractSchema, costSchema } = await import("../../modules/assessment-finance/schema");
  const { contractService } = await import("../../modules/assessment-finance/contracts");
  const { costService } = await import("../../modules/assessment-finance/costs");

  const hr = await db.jobFamily.findFirstOrThrow({ where: { name: HR } });
  const fin = await db.jobFamily.findFirstOrThrow({ where: { name: FIN } });
  const famId = (f: "hr" | "fin") => (f === "hr" ? hr.id : fin.id);
  const comp = async (name: string) => (await db.competency.findFirstOrThrow({ where: { name } })).id;
  for (const [i, c] of COURSES.entries()) {
    const r = await learningCourseService.create(user, learningCourseSchema.parse({
      title: c.title, code: c.code, learningType: c.learningType, delivery: c.delivery, durationHours: c.hours,
      provider: "مرکز رشد و توسعه مدیریت", instructor: `مدرس نمایشی (${P})`, description: NOTE, passThreshold: 60, minGap: 20,
      familyIds: [famId(c.family)], levels: [...c.levels], sortOrder: 9000 + i,
      syllabus: ["سرفصل ۱: مبانی", "سرفصل ۲: ابزارها", "سرفصل ۳: تمرین و پروژه"].join("\n"),
      competencies: [{ competencyId: await comp(c.target), targetScore: c.targetScore, weight: 2 }],
      criteria: [
        { label: "حضور و مشارکت", weight: 40, source: "attendance" },
        { label: "آزمون پایانی", weight: 60, source: "manual" },
      ],
    }));
    await db.learningCourse.update({ where: { id: r.id }, data: { legacyId: `${LID}course-${c.key}` } });
    ctx[`course:${c.key}`] = r.id;
  }

  // Annual plan 1405 (macro + holding targets), one row per course, and learning paths.
  await planAndPaths(ctx, famId);

  // Runs, each fulfilling its plan row.
  const dev = await db.assignmentEntryPath.findFirst({ where: { kind: "development" } });
  const run = async (key: string, courseKey: string, title: string, delivery: string, status: string, sessions: string[], cost?: number) => {
    const r = await runService.create(user, R.runSchema.parse({
      courseId: ctx[`course:${courseKey}`], code: `${P}-R-${key.toUpperCase()}`, title, entryPathId: dev?.id ?? null, delivery,
      startDate: sessions[0], endDate: sessions.at(-1), instructor: `مدرس نمایشی (${P})`,
      location: delivery === "in_person" || delivery === "blended" ? `تهران — سالن آموزش (${P})` : null,
      onlineUrl: delivery === "online" ? "https://example.com/demo-class" : null,
      capacity: 20, status, note: NOTE, planItemId: ctx[`planItem:${courseKey}`] ?? null, cost: cost ?? null,
    }));
    await db.learningRun.update({ where: { id: r.id }, data: { legacyId: `${LID}run-${key}` } });
    await saveSessions(r.id, R.sessionsSchema.parse({ sessions: sessions.map((d, i) => ({ sessionDate: d, startTime: "09:00", hours: 4, topic: `جلسه‌ی ${i + 1}` })) }));
    ctx[`run:${key}`] = r.id;
    return r.id;
  };
  const r1 = await run("relations", "relations", `${P} — اجرای ۱، آبان ۱۴۰۵`, "in_person", "running", ["1405/08/20", "1405/08/27"], 210_000_000);
  const r2 = await run("compensation", "compensation", `${P} — اجرای ۱ (اسپات‌پلیر)`, "offline", "enrolling", ["1405/09/01", "1405/09/30"]);

  // Engine → IDP (proposed) for احسان's latest finalized result (the appointment centre).
  const ehsan = personId(ctx, "ehsan");
  const res = await gapNeeds(ehsan);
  if (res?.basis.id !== candidateOf(ctx, "am", "ehsan")) throw new Error("احسان's latest basis is not the appointment centre");
  const items: Record<string, string> = {};
  for (const n of res.needs) {
    for (const s of n.suggestions) {
      const item = (await createPlanItem(D.createPlanItemSchema.parse({
        personId: ehsan, candidateId: res.basis.id, competencyId: n.competencyId, courseId: s.courseId, note: NOTE,
      }), user)) as { id: string };
      const key = COURSES.find((c) => ctx[`course:${c.key}`] === s.courseId)!.key;
      items[key] = item.id;
      ctx[`idp:${key}`] = item.id;
    }
  }
  // relations: approve → enrol in the in-person run → results (IDP «انجام‌شده» follows the enrolment).
  await changePlanStatus(items.relations!, D.planStatusSchema.parse({ action: "approve", note: NOTE }), user);
  await enrollFromPlan(items.relations!, D.planEnrollSchema.parse({ runId: r1 }), user);
  await E.enrollPeople(r1, R.enrollSchema.parse({ personIds: [personId(ctx, "moradian"), personId(ctx, "naderian")], source: "manager" }), user);
  const dto = (await getRunDto(r1))!;
  const list = await E.listEnrollments(r1);
  await E.saveAttendance(r1, R.attendanceSchema.parse({
    cells: list.flatMap((e) => dto.sessions.map((s, i) => ({
      enrollmentId: e.id, sessionId: s.id,
      status: e.person.id === personId(ctx, "naderian") && i === 1 ? "absent" : e.person.id === personId(ctx, "moradian") && i === 1 ? "late" : "present",
    }))),
  }));
  await E.saveScores(r1, R.scoresSchema.parse({
    cells: list.map((e) => ({ enrollmentId: e.id, key: "c2", value: e.person.id === ehsan ? 5 : e.person.id === personId(ctx, "naderian") ? 2 : 4 })),
  }));
  await E.finishRun(r1, user);
  // compensation: approve → enrol in the open offline run → SpotPlayer licence (stays «در حال اجرا»).
  await changePlanStatus(items.compensation!, D.planStatusSchema.parse({ action: "approve", note: NOTE }), user);
  await enrollFromPlan(items.compensation!, D.planEnrollSchema.parse({ runId: r2 }), user);
  const [enr] = (await E.listEnrollments(r2)).filter((e) => e.person.id === ehsan);
  await E.updateEnrollment(enr!.id, R.enrollmentSchema.parse({
    status: "in_progress", source: "gap", spotPlayerLicense: `${P}-LICENSE-0001`, spotPlayerUrl: "https://example.com/spotplayer-demo", note: NOTE,
  }));
  // performance stays «پیشنهادی» (no run yet) — the expert's decision.

  // Finance run (finished), blended run (open, licence) and an upcoming coaching run.
  const r3 = await run("statements", "statements", `${P} — اجرای ۱، مهر ۱۴۰۵`, "in_person", "running", ["1405/07/20", "1405/07/27", "1405/08/04"], 260_000_000);
  await E.enrollPeople(r3, R.enrollSchema.parse({ personIds: [personId(ctx, "saeed"), personId(ctx, "hanieh")], source: "manager" }), user);
  await finish(r3, { [personId(ctx, "saeed")]: 5, [personId(ctx, "hanieh")]: 4 }, {});
  const r4 = await run("modelling", "modelling", `${P} — اجرای ۱ (ترکیبی)`, "blended", "enrolling", ["1405/09/03", "1405/09/24"]);
  await E.enrollPeople(r4, R.enrollSchema.parse({ personIds: [personId(ctx, "hanieh")], source: "manager" }), user);
  const [hEnr] = await E.listEnrollments(r4);
  await E.updateEnrollment(hEnr!.id, R.enrollmentSchema.parse({
    status: "in_progress", source: "manager", spotPlayerLicense: `${P}-LICENSE-0002`, spotPlayerUrl: "https://example.com/spotplayer-demo", note: NOTE,
  }));
  const r5 = await run("leadership", "leadership", `${P} — اجرای ۱، دی ۱۴۰۵`, "in_person", "planned", ["1405/10/05", "1405/10/12", "1405/10/19", "1405/10/26"]);
  await E.enrollPeople(r5, R.enrollSchema.parse({ personIds: [personId(ctx, "mehdi"), personId(ctx, "rouhollah")], source: "direct" }), user);
  const done = (await E.listEnrollments(r1)).map((e) => `${e.person.fullName}: ${e.statusLabel} (${e.achievedPercent}٪)`);

  // Finance of the appointment centre (step 7f).
  const k = await contractService.create(user, contractSchema.parse({
    number: `${P}-K01`, title: `${P} — قرارداد نمایشی برگزاری کانون‌ها`, provider: `${P} — مؤسسه‌ی ارزیابی نمایشی`,
    startDate: "1405/07/01", endDate: "1405/12/29", totalAmount: 900_000_000, currency: "IRR", status: "active", description: NOTE,
    centers: [
      { centerId: ctx["centre:am"], amount: 500_000_000, basis: "۵ نفر از ۱۰ نفر قرارداد" },
      { centerId: ctx["centre:ch1-hr"], amount: 250_000_000, basis: "۳ نفر از ۱۰ نفر قرارداد" },
      { centerId: ctx["centre:ch1-fin"], amount: 150_000_000, basis: "۲ نفر از ۱۰ نفر قرارداد" },
    ],
  }));
  await db.assessmentContract.update({ where: { id: k.id }, data: { legacyId: `${LID}contract` } });
  ctx.contract = k.id;
  const am = ["ehsan", "mehdi", "rouhollah", "moradian", "naderian"].map((p) => candidateOf(ctx, "am", p as never));
  const cost = async (key: string, v: Record<string, unknown>) => {
    const r = await costService.create(user, costSchema.parse({ centerId: ctx["centre:am"], contractId: k.id, currency: "IRR", incurredOn: "1405/08/11", note: NOTE, ...v }));
    await db.assessmentCenterCost.update({ where: { id: r.id }, data: { legacyId: `${LID}cost-${key}` } });
  };
  await cost("assessors", { kind: "shared", category: "assessor_fee", title: `${P} — حق‌الزحمه‌ی ارزیابان`, amount: 300_000_000, method: "equal", shares: am.map((candidateId) => ({ candidateId, amount: null })) });
  await cost("venue", { kind: "shared", category: "venue", title: `${P} — سالن و پذیرایی`, amount: 100_000_000, method: "equal", shares: am.map((candidateId) => ({ candidateId, amount: null })) });
  await cost("psych", { kind: "direct", category: "assessment_test", title: `${P} — آزمون روانشناختی اختصاصی (احسان غریبی)`, amount: 40_000_000, candidateId: am[0] });

  log(`آموزش: برنامه‌ی ۱۴۰۵ با ${COURSES.length} ردیف، ۲ مسیر یادگیری، ${COURSES.length} دوره، ۵ اجرا (۲ پایان‌یافته، ۲ ثبت‌نام، ۱ برنامه‌ریزی‌شده)؛ IDP احسان: ${Object.keys(items).length} آیتم از موتور (انجام‌شده، در حال اجرا با لایسنس، پیشنهادی)\n   ${done.join("\n   ")}`);
  log(`امور مالی: قرارداد ۹۰۰ میلیون ریال برای ۳ کانون؛ ۳ هزینه روی کانون انتصابات (۴۴۰ میلیون در برابر سهم ۵۰۰ میلیون)`);
}
