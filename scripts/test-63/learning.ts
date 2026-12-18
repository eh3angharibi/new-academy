import assert from "node:assert/strict";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth/session";
import { addDays } from "@/lib/date-fa";
import { learningCourseSchema } from "@/modules/learning-courses/schema";
import { learningCourseService } from "@/modules/learning-courses/service";
import { planSchema, planItemSchema } from "@/modules/learning-plans/schema";
import { planService, planItemService } from "@/modules/learning-plans/service";
import { pathSchema } from "@/modules/learning-paths/schema";
import { pathService } from "@/modules/learning-paths/service";
import * as R from "@/modules/learning-runs/schema";
import { runService, saveSessions, getRunDto } from "@/modules/learning-runs/service";
import * as E from "@/modules/learning-runs/enrollments";
import {
  gapNeeds,
  createPlanItem,
  changePlanStatus,
  enrollFromPlan,
} from "@/modules/development-plans/service";
import * as D from "@/modules/development-plans/schema";
import { date } from "./assessment";
import { TAG, families, staff, people, label, type Ids, type Skill, type Person } from "./data";

const catalog = [
  [
    "negotiation",
    "مذاکره در اختلافات کاری",
    "hr",
    "تینا روشن",
    "in_person",
    "interactive",
    ["تفکیک موضع و منفعت", "شبیه‌سازی اختلاف شیفت و تنظیم صورت‌جلسه"],
  ],
  [
    "rewards",
    "طراحی نظام جبران خدمات",
    "hr",
    "علی به‌منش",
    "blended",
    "experiential",
    ["ارزش‌گذاری مشاغل", "شبیه‌سازی هزینه افزایش مزایا", "دفاع از مدل پرداخت در کمیته بودجه"],
  ],
  [
    "performance",
    "بازخورد و مدیریت عملکرد",
    "hr",
    "سارا دانش‌پور",
    "online",
    "feedback",
    ["انتخاب شاخص و خط مبنا", "تمرین گفت‌وگوی بازخورد با مدیر مستقیم"],
  ],
  [
    "analysis",
    "تحلیل جریان نقد و کیفیت سود",
    "fin",
    "پارسا رادمهر",
    "in_person",
    "formal",
    ["تطبیق اقلام غیرنقدی", "تحلیل سرمایه در گردش", "گزارش تصمیم برای کمیته مالی"],
  ],
  [
    "modeling",
    "ارزیابی اقتصادی پروژه",
    "fin",
    "بهناز فرزان",
    "blended",
    "experiential",
    ["پیش‌بینی جریان نقد", "آزمون حساسیت حجم فروش", "مدل‌سازی نقطه سربه‌سر"],
  ],
  [
    "risk",
    "مدیریت ریسک ارزی",
    "fin",
    "میلاد نیک‌اندیش",
    "offline",
    "formal",
    ["سنجش تعهدات باز", "مقایسه هزینه راهکارهای پوشش"],
  ],
] as const;
type Run = {
  skill: Skill;
  code: string;
  dates: string[];
  status: "done" | "running" | "enrolling" | "planned";
  members: Person[];
  budget: number;
  cost: number;
};
const runs: Run[] = [
  {
    skill: "negotiation",
    code: "N1",
    dates: ["04/15", "04/22"],
    status: "done",
    members: ["nastaran", "saman", "pouya", "omid", "leila", "nika", "shirin", "karen"],
    budget: 160,
    cost: 148,
  },
  {
    skill: "rewards",
    code: "C1",
    dates: ["05/06", "05/13", "05/20"],
    status: "done",
    members: ["nastaran", "pouya", "shirin", "omid"],
    budget: 180,
    cost: 172,
  },
  {
    skill: "analysis",
    code: "A1",
    dates: ["05/10", "05/17", "05/24"],
    status: "done",
    members: ["mina", "arash", "roya", "kamran", "ava", "radin"],
    budget: 210,
    cost: 192,
  },
  {
    skill: "modeling",
    code: "M1",
    dates: ["06/07", "06/14", "06/21"],
    status: "done",
    members: ["mina", "arash", "roya", "ava", "radin"],
    budget: 180,
    cost: 170,
  },
  {
    skill: "rewards",
    code: "C2",
    dates: ["09/18", "09/25", "10/02"],
    status: "running",
    members: ["saman", "leila", "karen"],
    budget: 150,
    cost: 128,
  },
  {
    skill: "risk",
    code: "R1",
    dates: ["10/06", "10/13"],
    status: "enrolling",
    members: ["mina", "ava", "roya", "radin"],
    budget: 96,
    cost: 84,
  },
  {
    skill: "performance",
    code: "P1",
    dates: ["11/06", "11/13"],
    status: "planned",
    members: ["nastaran", "shirin"],
    budget: 120,
    cost: 105,
  },
];

export async function learning(ids: Ids, user: CurrentUser) {
  const foundation = await db.orgUnit.findFirstOrThrow({ where: { kind: "holding", parentId: null } });
  ids.plan = (
    await planService.create(
      user,
      planSchema.parse({
        title: label("برنامه توسعه مدیران | سال ۱۴۰۵"),
        year: 1405,
        status: "approved",
        approvedAt: "1405/01/18",
        approvalRef: `${TAG}/L-01`,
        description: "آموزش مدیران بر اساس شکاف‌های مصاحبه شغلی، تمرین عملی و سنجش مجدد پس از تحویل پروژه",
        targetHoursPerPerson: 24,
        targetParticipationPercent: 85,
        budget: runs.reduce((n, r) => n + r.budget, 0) * 1e6,
        targets: [{ orgUnitId: foundation.id, targetHoursPerPerson: 24, targetParticipationPercent: 85 }],
      }),
    )
  ).id;
  for (const [i, [skill, name, f, instructor, delivery, learningType, topics]] of catalog.entries()) {
    const course = await learningCourseService.create(
      user,
      learningCourseSchema.parse({
        title: label(name),
        code: `${TAG}-L0${i + 1}`,
        learningType,
        delivery,
        instructor,
        provider: label("مدرسه مدیران آینده"),
        description: `خروجی کارگاه «${topics.at(-1)}» است. مدرس کیفیت تحلیل و قابلیت اجرای راه‌حل را در یک پرونده واقعی محیط کار می‌سنجد.`,
        syllabus: topics.join("\n"),
        durationHours: topics.length * 4,
        passThreshold: 65,
        minGap: 15,
        spotPlayerCourseId: delivery === "offline" || delivery === "blended" ? `${TAG}-VIDEO-${i}` : null,
        competencies: [{ competencyId: ids[`skill:${skill}`], targetScore: 80, weight: 2 }],
        familyIds: [ids[f]],
        levels: [2, 3, 4],
        criteria: [
          { label: "حضور و مشارکت", source: "attendance", weight: 30 },
          { label: "آزمون کاربردی", source: "manual", weight: 30 },
          { label: "ارائه نمونه کار", source: "manual", weight: 40 },
        ],
      }),
    );
    ids[`course:${skill}`] = course.id;
  }
  for (const f of ["hr", "fin"] as const) {
    const steps = catalog
      .filter((c) => c[2] === f)
      .map(([skill, , , , , , topics], i) => ({
        courseId: ids[`course:${skill}`],
        stage: i + 1,
        isRequired: i !== 2,
        note: `ارائه شواهد یادگیری از تمرین «${topics.at(-1)}»`,
      }));
    ids[`path:${f}`] = (
      await pathService.create(
        user,
        pathSchema.parse({
          name: label(`مسیر آمادگی مدیران ${families[f]}`),
          familyId: ids[f],
          levels: [2, 3, 4],
          steps,
          description: "دو کارگاه پایه و یک مرحله تکمیلی با بازخورد مربی",
        }),
      )
    ).id;
  }
  // Resolve each suggestion while the original assessment is still the latest result.
  for (const k of people) {
    if (k === "nika") continue;
    const basis = await gapNeeds(ids[k]);
    assert(basis);
    for (const need of basis.needs) {
      for (const s of need.suggestions) {
        const course = catalog.find(([skill]) => ids[`course:${skill}`] === s.courseId);
        if (!course) continue;
        const item = await createPlanItem(
          D.createPlanItemSchema.parse({
            personId: ids[k],
            candidateId: basis.basis.id,
            competencyId: need.competencyId,
            courseId: s.courseId,
            note: label(`رفع شکاف ${need.name} با تمرین «${course[6].at(-1)}»`),
          }),
          user,
        );
        ids[`item:${k}:${course[0]}`] = item.id;
        if (course[0] !== "performance" || k === "leila") {
          await changePlanStatus(
            item.id,
            D.planStatusSchema.parse({
              action: "approve",
              note: label("تأیید مدیر واحد برای آموزش و ارائه پروژه"),
            }),
            user,
          );
        }
      }
    }
  }
  for (const r of runs) {
    const courseId = ids[`course:${r.skill}`];
    const [, name, , instructor, delivery, , topics] = catalog.find((c) => c[0] === r.skill)!;
    const dates = r.dates.map((d) => `1405/${d}`);
    const completed = r.status === "done";
    const item = await planItemService.create(
      user,
      planItemSchema.parse({
        planId: ids.plan,
        courseId,
        quarter: Math.ceil(Number(r.dates[0].slice(0, 2)) / 3),
        plannedParticipants: r.members.length + 1,
        plannedBudget: r.budget * 1e6,
        priority: completed ? "high" : "normal",
        origin: r.skill === "risk" ? "path" : "gap",
        note: label(`گروه ${r.code} با تحویل پروژه به مدیر واحد`),
      }),
    );
    const run = await runService.create(
      user,
      R.runSchema.parse({
        courseId,
        code: `${TAG}-${r.code}`,
        title: label(`${name} | گروه ${r.code}`),
        delivery,
        entryPathId: ids.development,
        startDate: dates[0],
        endDate: dates.at(-1),
        instructor,
        capacity: 12,
        cost: r.cost * 1e6,
        planItemId: item.id,
        location:
          delivery === "in_person" || delivery === "blended"
            ? "تهران، ساختمان آموزش، کلاس ۲۰۳"
            : "کلاس مجازی مدرسه مدیران",
        status: completed ? "running" : r.status,
        note: "جمع‌بندی تکالیف در پایان جلسه آخر و ارائه گزارش به مدیر مستقیم",
      }),
    );
    ids[r.code] = run.id;
    await saveSessions(
      run.id,
      R.sessionsSchema.parse({
        sessions: dates.map((sessionDate, i) => ({
          sessionDate,
          startTime: "09:00",
          hours: 4,
          topic: topics[i],
        })),
      }),
    );
    const direct = [];
    for (const k of r.members) {
      const plan = ids[`item:${k}:${r.skill}`];
      if (plan) await enrollFromPlan(plan, D.planEnrollSchema.parse({ runId: run.id }), user);
      else direct.push(ids[k]);
    }
    if (direct.length)
      await E.enrollPeople(
        run.id,
        R.enrollSchema.parse({ personIds: direct, source: completed ? "manager" : "direct" }),
        user,
      );
    const list = await E.listEnrollments(run.id);
    const dto = await getRunDto(run.id);
    assert(dto && list.length === r.members.length);
    if (r.status === "running" || delivery === "offline") {
      for (const [i, e] of list.entries())
        await E.updateEnrollment(
          e.id,
          R.enrollmentSchema.parse({
            status: delivery === "offline" ? "registered" : "in_progress",
            source: e.source,
            spotPlayerLicense: `${TAG}-SAMPLE-${r.code}-0${i + 1}`,
            note: label("شناسه تمرینی برای نمایش پنل شخصی و فاقد اعتبار بیرونی"),
          }),
          user.id,
        );
    }
    if (!completed && r.status !== "running") continue;
    await E.saveAttendance(
      run.id,
      R.attendanceSchema.parse({
        cells: list.flatMap((e) =>
          dto.sessions.slice(0, completed ? dates.length : 2).map((s, i) => ({
            enrollmentId: e.id,
            sessionId: s.id,
            status:
              e.person.id === ids.nika && i === 1
                ? "absent"
                : e.person.id === ids.saman && i === 0
                  ? "late"
                  : "present",
          })),
        ),
      }),
    );
    if (!completed) continue;
    await E.saveScores(
      run.id,
      R.scoresSchema.parse({
        cells: list.flatMap((e) => {
          const idx = r.members.findIndex((k) => ids[k] === e.person.id);
          const scores =
            e.person.id === ids.nika
              ? [2, 1]
              : e.person.id === ids.nastaran
                ? [r.code === "N1" ? 4 : 5, 5]
                : [3 + (idx % 3), 4 + (idx % 2)];
          return scores.map((value, i) => ({ enrollmentId: e.id, key: `c${i + 2}`, value }));
        }),
      }),
    );
    await E.finishRun(run.id, user);
    await db.learningRun.update({ where: { id: run.id }, data: { finishedAt: date(dates.at(-1)!) } });
  }
  // Preserve the actual service transitions while dating the imported history.
  for (const k of people) {
    const items = await db.developmentPlanItem.findMany({
      where: { personId: ids[k] },
      include: { enrollment: { include: { run: true } } },
    });
    for (const i of items) {
      const proposed = date(staff[k][7] === "hr" ? "1405/03/25" : "1405/04/12");
      const decided = addDays(proposed, 2);
      const run = i.enrollment?.run;
      const doneAt = i.status === "done" ? run?.finishedAt : null;
      await db.developmentPlanItem.update({
        where: { id: i.id },
        data: { createdAt: proposed, decidedAt: i.decidedAt ? decided : null, doneAt },
      });
      const events = await db.personEvent.findMany({ where: { refId: i.id } });
      for (const event of events) {
        const occurredAt =
          event.kind === "learning_recommended"
            ? proposed
            : event.title.includes("تأیید شد")
              ? decided
              : event.title.includes("انجام شد")
                ? doneAt
                : run?.startDate;
        assert(occurredAt, event.title);
        await db.personEvent.update({ where: { id: event.id }, data: { occurredAt } });
      }
    }
  }
}
