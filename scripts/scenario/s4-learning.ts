/**
 * Stage 4 — «آموزش و توسعه»: احسان's gaps → courses with target competencies → learning path →
 * 1405 plan (+ a holding target) → runs: sessions, enrolment, attendance, Likert scores, results,
 * SpotPlayer licences.
 */
import { adminUser, app, rnd, say, stage, T, TAG, type Ctx } from "./common";

const COURSES = [
  { key: "planning", code: "SCN-L101", title: `برنامه‌ریزی و سازماندهی عملیاتی ${TAG}`, learningType: "formal", delivery: "online",
    hours: 8, instructor: "دکتر حمید نوری", comps: [["planning", 75, 3]] as const, quarter: 1, budget: 150_000_000 },
  { key: "negotiation", code: "SCN-L102", title: `مذاکره‌ی حرفه‌ای برای مدیران ${TAG}`, learningType: "interactive", delivery: "in_person",
    hours: 12, instructor: "دکتر مهدی کاظمی", comps: [["negotiation", 75, 3], ["persuasion", 75, 2]] as const, quarter: 1, budget: 300_000_000 },
  { key: "self", code: "SCN-L103", title: `خودشناسی و توسعه‌ی فردی مدیران ${TAG}`, learningType: "feedback", delivery: "offline",
    hours: 6, instructor: "دکتر لیلا صادقی", comps: [["individual", 65, 2], ["cognitive", 65, 1]] as const, quarter: 2, budget: 120_000_000 },
];

export async function stage4(ctx: Ctx) {
  stage("مرحله‌ی ۴ — آموزش و توسعه (۱۴۰۵)");
  const db = await app();
  const user = await adminUser();
  const { learningCourseSchema } = await import("../../modules/learning-courses/schema");
  const { learningCourseService } = await import("../../modules/learning-courses/service");
  const { pathSchema } = await import("../../modules/learning-paths/schema");
  const { pathService } = await import("../../modules/learning-paths/service");
  const { planSchema, planItemSchema } = await import("../../modules/learning-plans/schema");
  const { planService, planItemService } = await import("../../modules/learning-plans/service");
  const R = await import("../../modules/learning-runs/schema");
  const { runService, saveSessions, getRunDto } = await import("../../modules/learning-runs/service");
  const E = await import("../../modules/learning-runs/enrollments");
  const dev = await db.assignmentEntryPath.findFirst({ where: { kind: "development" } });

  for (const [i, c] of COURSES.entries()) {
    const r = await learningCourseService.create(user, learningCourseSchema.parse({
      title: c.title, code: c.code, learningType: c.learningType, delivery: c.delivery, durationHours: c.hours,
      provider: "مرکز رشد و توسعه مدیریت", instructor: c.instructor, passThreshold: 60, sortOrder: i + 1,
      description: "دوره‌ی تستی؛ از گپ‌های کانون ۱۴۰۴ احسان غریبی", syllabus: "سرفصل تستی",
      familyIds: [ctx.familyCeo, ctx.familyHr], levels: [1, 2, 4],
      competencies: c.comps.map(([k, target, weight]) => ({ competencyId: ctx[`comp:${k}`], targetScore: target, weight })),
      criteria: [
        { label: "حضور و مشارکت", weight: 30, source: "attendance" },
        { label: "آزمون پایانی", weight: 40, source: "manual" },
        { label: "پروژه‌ی کلاسی", weight: 30, source: "manual" },
      ],
      links: [{ title: "معرفی دوره", url: "https://example.com/course" }],
    }));
    await db.learningCourse.update({ where: { id: r.id }, data: { legacyId: `${T}course-${c.key}` } });
    ctx[`course:${c.key}`] = r.id;
  }
  say("کاتالوگ دوره‌ها", "آموزش و توسعه ← کاتالوگ دوره‌ها ← دوره‌ی جدید (نوع یادگیری، شیوه‌ی ارائه، شایستگی‌های هدف، معیارهای ارزشیابی)", [
    ...COURSES.map((c) => `${c.code} ${c.title} — ${c.hours} ساعت؛ هدف: ${c.comps.map(([k, t]) => `${k}→${t}`).join("، ")}`),
    "معیارها: حضور ۳۰٪ (خودکار از حضور و غیاب)، آزمون ۴۰٪، پروژه ۳۰٪ (لیکرت ۱ تا ۵)؛ حد نصاب قبولی ۶۰٪",
  ]);

  await pathService.create(user, pathSchema.parse({
    name: `مسیر یادگیری مدیریت عامل — ارشد ${TAG}`, familyId: ctx.familyCeo, levels: [1],
    description: "دوره‌های مرحله‌ی قبل پیش‌نیاز مرحله‌ی بعدند",
    steps: [
      { courseId: ctx["course:planning"], stage: 1, isRequired: true },
      { courseId: ctx["course:negotiation"], stage: 2, isRequired: true },
      { courseId: ctx["course:self"], stage: 3, isRequired: false, note: "اختیاری" },
    ],
  }));
  say("مسیر یادگیری", "آموزش و توسعه ← مسیرهای یادگیری ← مسیر جدید", ["برنامه‌ریزی (مرحله ۱) ← مذاکره (مرحله ۲) ← خودشناسی (مرحله ۳، اختیاری)"]);

  const plan = await planService.create(user, planSchema.parse({
    year: 1405, title: `برنامه‌ی آموزشی سال ۱۴۰۵ ${TAG}`, status: "approved", approvedAt: "1405/01/15",
    approvalRef: "مصوبه‌ی شورای سیاست‌گذاری ۱۴۰۵/۰۱", targetHoursPerPerson: 40, targetParticipationPercent: 80,
    budget: 2_000_000_000, description: "برنامه‌ی سالانه‌ی تستی",
    targets: [{ orgUnitId: ctx.mehdiHolding, targetHoursPerPerson: 30, targetParticipationPercent: 70 }],
  }));
  for (const c of COURSES) {
    const r = await planItemService.create(user, planItemSchema.parse({
      planId: plan.id, courseId: ctx[`course:${c.key}`], quarter: c.quarter, plannedRuns: 1, plannedParticipants: 20,
      plannedBudget: c.budget, priority: "high", origin: "gap", note: "از گپ‌های کانون ۱۴۰۴",
    }));
    ctx[`item:${c.key}`] = r.id;
  }
  say("برنامه‌ی سالانه", "آموزش و توسعه ← برنامه‌ی سالانه ← برنامه‌ی جدید، سپس ردیف‌ها", [
    "۱۴۰۵، تأییدشده: هدف کلان ۴۰ ساعت/نفر، مشارکت ۸۰٪، بودجه ۲ میلیارد ریال",
    "هدف اختصاصی هلدینگ «پایا ترابر سینا»: ۳۰ ساعت/نفر، مشارکت ۷۰٪",
    "۳ ردیف با منشأ «گپ شایستگی کانون»، اولویت بالا، فصل و بودجه‌ی هر ردیف",
  ]);

  async function run(k: string, title: string, sessions: string[], hours: number, people: [string, "gap" | "manager"][], finish: boolean) {
    const c = COURSES.find((x) => x.key === k)!;
    const r = await runService.create(user, R.runSchema.parse({
      courseId: ctx[`course:${k}`], code: c.code.replace("L", "R"), title, entryPathId: dev?.id ?? null, delivery: c.delivery,
      startDate: sessions[0], endDate: sessions.at(-1), instructor: c.instructor,
      location: c.delivery === "in_person" ? "تهران — سالن آموزش مرکز" : null,
      onlineUrl: c.delivery === "online" ? "https://meet.example.com/scn" : null,
      capacity: 25, planItemId: ctx[`item:${k}`], cost: finish ? rnd(12, 30) * 10_000_000 : null,
      status: finish ? "running" : "enrolling",
    }));
    await db.learningRun.update({ where: { id: r.id }, data: { legacyId: `${T}run-${k}` } });
    await saveSessions(r.id, R.sessionsSchema.parse({
      sessions: sessions.map((s, i) => ({ sessionDate: s, startTime: "09:00", hours, topic: `جلسه‌ی ${i + 1}` })),
    }));
    const warnings: string[] = [];
    for (const src of ["gap", "manager"] as const) {
      const ids = people.filter(([, s]) => s === src).map(([p]) => ctx[p]!);
      if (ids.length) warnings.push(...(await E.enrollPeople(r.id, R.enrollSchema.parse({ personIds: ids, source: src }), user)).prerequisites);
    }
    if (!finish) return { id: r.id, out: warnings.map((w) => `هشدار پیش‌نیاز: ${w}`) };
    const dto = (await getRunDto(r.id))!;
    const list = await E.listEnrollments(r.id);
    await E.saveAttendance(r.id, R.attendanceSchema.parse({
      cells: list.flatMap((e) => dto.sessions.map((s, i) => ({
        enrollmentId: e.id, sessionId: s.id, status: e.person.id === ctx.mehdi && i === 1 ? "late" : "present",
      }))),
    }));
    await E.saveScores(r.id, R.scoresSchema.parse({
      cells: list.flatMap((e) => dto.criteria.filter((x) => x.source === "manual").map((m) => ({
        enrollmentId: e.id, key: m.key, value: e.person.id === ctx.ehsan ? (m.key === "c2" ? 5 : 4) : rnd(3, 5),
      }))),
    }));
    await E.finishRun(r.id, user);
    const done = await E.listEnrollments(r.id);
    return {
      id: r.id,
      out: [...warnings.map((w) => `هشدار پیش‌نیاز: ${w}`),
        ...done.map((e) => `${e.person.fullName}: حضور ${e.attendancePercent}٪ · امتیاز ${e.achievedPercent}٪ · ${e.statusLabel} · ${e.earnedHours ?? 0} ساعت`)],
    };
  }

  const r1 = await run("planning", "اجرای ۱ — فروردین ۱۴۰۵", ["1405/01/20", "1405/01/27"], 4, [["ehsan", "gap"]], true);
  say("اجرای دوره‌ی برنامه‌ریزی (آنلاین)", "اجرای دوره‌ها ← اجرای جدید ← جلسات ← ثبت‌نام ← حضور و غیاب ← نمره‌ها ← ثبت نتایج", r1.out);
  const r2 = await run("negotiation", "اجرای ۱ — اردیبهشت ۱۴۰۵", ["1405/02/10", "1405/02/17", "1405/02/24"], 4,
    [["ehsan", "gap"], ["mehdi", "manager"]], true);
  say("اجرای دوره‌ی مذاکره (حضوری)", "همان فرم‌ها؛ مهدی فرهادی با «معرفی مدیر/هلدینگ»", r2.out);
  const r3 = await run("self", "اجرای ۱ — تابستان ۱۴۰۵ (اسپات‌پلیر)", ["1405/04/01"], 6, [["ehsan", "gap"], ["mehdi", "manager"]], false);
  const people = await db.personProfile.findMany({ where: { id: { in: [ctx.ehsan!, ctx.mehdi!] } }, select: { nationalId: true } });
  const imp = await E.importLicenses(r3.id, people.map((p, i) => `${p.nationalId}\tSCN-SPOT-000${i + 1}\thttps://app.spotplayer.ir/`).join("\n"));
  say("اجرای دوره‌ی خودشناسی (آفلاین، اسپات‌پلیر)", "اجرای دوره ← ورود گروهی لایسنس (کد ملی ⇥ لایسنس ⇥ لینک)", [
    ...r3.out, `${imp.updated} لایسنس با کد ملی تطبیق داده شد؛ اجرا در وضعیت «ثبت‌نام» می‌ماند (در حال گذراندن)`,
  ]);
}
