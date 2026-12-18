import assert from "node:assert/strict";
import type { CurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { addDays, jalaliToDate, parseJalaliString, formatJalaliString, dateToJalali } from "@/lib/date-fa";
import { competencySchema } from "@/modules/competencies/schema";
import { competencyService } from "@/modules/competencies/service";
import { competencyModelSchema, modelStatusActionSchema } from "@/modules/competency-models/schema";
import { competencyModelService } from "@/modules/competency-models/service";
import { changeModelStatus } from "@/modules/competency-models/workflow";
import { assessorSchema } from "@/modules/assessors/schema";
import { assessorService } from "@/modules/assessors/service";
import { assessmentToolSchema } from "@/modules/assessment-tools/schema";
import { assessmentToolService } from "@/modules/assessment-tools/service";
import { centerSchema, teamSchema, exercisesSchema } from "@/modules/assessment-centers/schema";
import { centerService, saveTeam, saveExercises } from "@/modules/assessment-centers/service";
import { candidateSchema } from "@/modules/assessment-candidates/schema";
import { candidateService } from "@/modules/assessment-candidates/service";
import { integrationSchema, ratingSheetSchema } from "@/modules/assessment-ratings/schema";
import { saveSheet } from "@/modules/assessment-ratings/service";
import { getIntegration, saveIntegration } from "@/modules/assessment-ratings/integration";
import { computeResults } from "@/modules/assessment-ratings/results";
import { reviewSchema } from "@/modules/center-reviews/schema";
import { reviewService } from "@/modules/center-reviews/service";
import { recommendationFor } from "../scenario/common";
import {
  competencies,
  expected,
  families,
  label,
  matrix,
  staff,
  TAG,
  type Center,
  type Ids,
  type Person,
  type Skill,
} from "./data";

const assessors = [
  ["فریبا", "آذریان", "lead", "سرارزیاب و مسئول جلسه یکپارچه‌سازی"],
  ["نوید", "کیان‌مهر", "assessor", "مصاحبه ساختاریافته و شبیه‌سازی تصمیم مدیر"],
  ["سپیده", "مهرافروز", "psychologist", "سنجش استدلال تحلیلی و بازخورد فردی"],
] as const;
const tools = [
  [
    "مصاحبه تخصصی شغل",
    "interview_structured",
    "individual",
    50,
    [0, 1, 2],
    "نمونه تصمیم شغلی، گزینه‌های جایگزین و پیامد هر گزینه را ثبت کنید.",
  ],
  [
    "کارتابل مدیر در روز بحران",
    "in_basket",
    "individual",
    40,
    [3, 5, 7],
    "نامه‌های فوری را اولویت‌بندی کنید و گزارش بدون مشخصات فردی تحویل دهید.",
  ],
  [
    "جلسه تغییر فرایند",
    "group_discussion",
    "group",
    45,
    [3, 4, 5],
    "در پایان جلسه مسئول، مهلت و شاخص نتیجه مورد توافق گروه را اعلام کنید.",
  ],
  [
    "آزمون استدلال تحلیلی",
    "test",
    "individual",
    30,
    [6],
    "فرض‌های ناسازگار را شناسایی کنید و پاسخ را بر مبنای داده معتبر توضیح دهید.",
  ],
] as const;
export const date = (s: string) => jalaliToDate(parseJalaliString(s)!);
const compId = (ids: Ids, k: Skill) => ids[`skill:${k}`];
export async function setupAssessment(ids: Ids, user: CurrentUser) {
  for (const k of Object.keys(competencies) as Skill[]) {
    const [name, positive, negative] = competencies[k];
    const row =
      k === "gate" || k === "reasoning"
        ? await competencyService.create(
            user,
            competencySchema.parse({
              name,
              category: k === "gate" ? "organizational" : "psychological",
              scoring: k === "gate" ? "gate" : "scored",
              code: `${TAG}-${k.toUpperCase()}`,
              description:
                k === "gate"
                  ? "شرط لازم برای دسترسی به گزارش‌های فردی"
                  : "تشخیص الگو و اعتبارسنجی فرض‌ها در مسئله زمان‌دار",
              indicators: [{ text: positive }, { text: `نشانه نیاز به بهبود | ${negative}` }],
            }),
          )
        : await db.competency.findFirstOrThrow({ where: { name, isActive: true, scoring: "scored" } });
    ids[`skill:${k}`] = row.id;
  }
  for (const f of ["hr", "fin"] as const) {
    const model = await competencyModelService.create(
      user,
      competencyModelSchema.parse({
        name: label(`آمادگی مدیریت میانی در گروه ${families[f]}`),
        familyId: ids[f],
        levels: [2],
        entryPathId: ids[`entry:${f}`],
        description:
          "سه شایستگی تخصصی با وزن دو، سه شایستگی عمومی و آزمون استدلال. رعایت محرمانگی شرط الزامی است.",
        items: matrix[f].map((k, i) => ({
          competencyId: compId(ids, k),
          expectedScore: expected[i],
          weight: i < 3 ? 2 : 1,
          isRequired: true,
        })),
      }),
    );
    await changeModelStatus(
      model.id,
      modelStatusActionSchema.parse({
        action: "approve",
        approvedAt: "1405/02/10",
        approvalRef: `${TAG}/M-${f} | مصوبه کارگروه طراحی کانون`,
      }),
    );
    ids[`model:${f}`] = model.id;
  }
  for (const [i, [firstName, lastName, role, notes]] of assessors.entries()) {
    const a = await assessorService.create(
      user,
      assessorSchema.parse({
        firstName,
        lastName: label(lastName),
        isExternal: i === 1,
        organization: label(i === 1 ? "مؤسسه سنجش آبان" : "کارگروه ارزیابی مرکز"),
        expertise: i === 2 ? ["psychological"] : ["general", "specialized", "organizational"],
        userId: i === 0 ? ids.assessorUser : null,
        psychApprovedAt: i === 2 ? "1405/02/08" : null,
        notes,
        mobile: `0912006390${i}`,
      }),
    );
    ids[role] = a.id;
  }
  for (const [i, [name, method, format, durationMinutes, indexes, description]] of tools.entries()) {
    const competencyIds = [
      ...new Set(indexes.flatMap((n) => [compId(ids, matrix.hr[n]), compId(ids, matrix.fin[n])])),
    ];
    ids[`tool:${i}`] = (
      await assessmentToolService.create(
        user,
        assessmentToolSchema.parse({
          name: label(name),
          method,
          format,
          durationMinutes,
          description,
          competencyIds,
          difficulty: i === 3 ? "simple" : "challenging",
        }),
      )
    ).id;
  }
}

export async function center(ids: Ids, user: CurrentUser, c: Center) {
  const { family: f, code, start, end } = c;
  const skills = matrix[f];
  const input = {
    code: `${TAG}-${code}`,
    title: label(c.title),
    entryPathId: ids[`entry:${f}`],
    executor: label("گروه ارزیابی مدیران"),
    venue: `تهران، ساختمان آموزش، سالن ${f === "hr" ? "سرو" : "سپیدار"}`,
    startDate: start,
    endDate: end,
    centerWeight: 70,
    psychologyWeight: 30,
    description:
      "روز اول مصاحبه و کارتابل، روز دوم بحث گروهی و آزمون تحلیلی. جمع‌بندی با حضور هر سه ارزیاب انجام می‌شود.",
  };
  const { id } = await centerService.create(user, centerSchema.parse(input));
  ids[code] = id;
  await db.assessmentCenter.update({ where: { id }, data: { legacyId: `${TAG}:center:${code}` } });
  const members = assessors.map(([, , role]) => ({ assessorId: ids[role], role }));
  await saveTeam(id, teamSchema.parse({ members }));
  const configured = await saveExercises(
    id,
    exercisesSchema.parse({
      exercises: tools.map(([, , , , indexes, note], i) => ({
        toolId: ids[`tool:${i}`],
        sessionDate: i < 2 ? start : end,
        note,
        competencyIds: indexes.map((n) => compId(ids, skills[n])),
      })),
    }),
  );
  const keys = Object.keys(c.scores) as Person[];
  const change = (status: string) => centerService.update(user, id, centerSchema.parse({ ...input, status }));
  for (const k of keys) {
    assert.equal(staff[k][7], f);
    const values = {
      centerId: id,
      personId: ids[k],
      targetJobTitleId: ids[`title:${f}2`],
      targetUnitId: ids[`unit:${f}`],
      nominatingUnitId: ids.company,
      nominationLetterNo: `${TAG}/${code}/${101 + keys.indexOf(k)}`,
      nominationLetterDate: formatJalaliString(dateToJalali(addDays(date(start), code === "H3" ? -25 : -10))),
      note: label(staff[k][9]),
      assessors: members,
    };
    const cand = await candidateService.create(user, candidateSchema.parse(values));
    assert.equal(cand.model?.id, ids[`model:${f}`]);
    const cid = (ids[`${code}:${k}`] = cand.id);
    await db.assessmentCandidate.update({
      where: { id: cid },
      data: { legacyId: `${TAG}:candidate:${code}:${k}` },
    });
    if (code === "H3") continue;
    await candidateService.update(user, cid, candidateSchema.parse({ ...values, status: "present" }));
    await db.personEvent.updateMany({
      where: { refId: cid, kind: "center_status" },
      data: { occurredAt: date(start) },
    });
  }
  if (code === "H3") return;
  await change("running");
  if (code === "F2") return;
  const rows = c.scores;
  for (const k of keys) {
    const cid = ids[`${code}:${k}`];
    const scores = rows[k]!;
    for (const [a, member] of members.entries()) {
      const ratings = [];
      for (const [j, exercise] of tools.entries()) {
        if ((j === 3) !== (a === 2)) continue;
        const exerciseId = configured.exercises.find((e) => e.toolId === ids[`tool:${j}`])!.id;
        for (const n of exercise[4]) {
          const base = scores[n],
            skill = skills[n];
          const diff = (a === 0 ? -1 : a === 1 ? 1 : 0) * (1 + ((j + n + keys.indexOf(k)) % 4));
          const good = typeof base === "boolean" ? base : base >= expected[n]!;
          ratings.push({
            exerciseId,
            competencyId: compId(ids, skill),
            score: typeof base === "number" ? base + diff : null,
            passed: typeof base === "boolean" ? base : null,
            evidence: `${exercise[0]} | ${competencies[skill][good ? 1 : 2]}. ${a === 0 ? "مشاهده مستقیم" : a === 1 ? "بازبینی شواهد مکتوب" : "بررسی پاسخ‌نامه"}`,
          });
        }
      }
      await saveSheet(cid, member.assessorId, ratingSheetSchema.parse({ ratings }));
    }
  }
  await change("integration");
  for (const k of keys) {
    const cid = ids[`${code}:${k}`];
    const view = await getIntegration(cid);
    const items = view.items.map((item, n) => {
      assert.equal(item.id, compId(ids, skills[n]));
      const passed = item.scoring === "gate" ? item.raw.passVotes > item.raw.failVotes : null;
      const consensusScore = item.raw.average;
      assert.equal(passed ?? consensusScore, rows[k]![n]);
      const good = passed ?? consensusScore! >= item.expectedScore!;
      return {
        ...item,
        competencyId: item.id,
        consensusScore,
        passed,
        note: competencies[skills[n]][good ? 1 : 2],
      };
    });
    const result = computeResults(items, view.weights);
    const recommendation = result.gatePassed ? recommendationFor(result.finalScore!) : "reject";
    const ranked = items
      .filter((i) => i.consensusScore !== null)
      .sort((a, b) => b.consensusScore! - a.consensusScore!);
    const strengths =
      ranked
        .filter((i) => i.consensusScore! >= i.expectedScore!)
        .slice(0, 2)
        .map((i) => i.note)
        .join(". ") || `بهترین عملکرد نسبی در ${ranked[0].name} ثبت شد.`;
    const weakest = ranked.sort(
      (a, b) => a.consensusScore! - a.expectedScore! - (b.consensusScore! - b.expectedScore!),
    )[0];
    const developmentAreas = !result.gatePassed
      ? "حذف اطلاعات هویتی از گزارش پیش از ارائه به گروه"
      : weakest.consensusScore! >= weakest.expectedScore!
        ? `انتقال تجربه در زمینه ${weakest.name} به یک همکار و بازبینی اثر آن پس از سه ماه.`
        : `اولویت تمرین بعدی، ${weakest.name} است. ${weakest.note}.`;
    const opinion = {
      appoint: "آماده پذیرش مسئولیت با بازبینی عملکرد در پایان سه ماه",
      conditional: "پذیرش مسئولیت با همراهی راهنما و گزارش پیشرفت ماهانه",
      develop: "اجرای برنامه توسعه و بررسی مجدد پس از ارائه نمونه کار",
      reject: "توقف معرفی تا احراز شرط محرمانگی در سنجش بعدی",
    }[recommendation];
    await saveIntegration(
      cid,
      integrationSchema.parse({
        items,
        developabilityScore: Math.min(96, Math.round(result.finalScore!) + 9),
        recommendation,
        strengths,
        developmentAreas,
        growthCenterOpinion: label(opinion),
        centerExpertOpinion: `با توجه به تجربه «${staff[k][9]}»، یک نمونه تصمیم مدیریتی با مستندات و شاخص نتیجه تا جلسه بعد ارائه شود.`,
        finalize: true,
      }),
      user,
    );
    // Import the historical session date on the new demo result and its timeline entry together.
    await db.assessmentCandidate.update({ where: { id: cid }, data: { finalizedAt: date(end) } });
    await db.personEvent.updateMany({
      where: { refId: cid, kind: "result_finalized" },
      data: { occurredAt: date(end) },
    });
  }
  const criteria = await db.centerReviewCriterion.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });
  for (const [i, respondentType] of ["observer", "assessor", "candidate"].entries()) {
    const scores = criteria
      .filter((r) => !r.respondents.length || r.respondents.includes(respondentType))
      .map((r, n) => ({ criterionId: r.id, score: Math.max(1, r.maxScore - ((i + n + keys.length) % 3)) }));
    if (!scores.length) continue;
    await reviewService.create(
      user,
      reviewSchema.parse({
        centerId: id,
        respondentType,
        respondentName: i === 0 ? label("ناظر کیفیت اجرا") : null,
        reviewedAt: end,
        assessorId: i === 1 ? ids.lead : null,
        candidateId: i === 2 ? ids[`${code}:${keys[0]}`] : null,
        scores,
        comment: [
          "زمان تحویل کارتابل و محرمانگی پاسخ‌ها کنترل شد.",
          "تطبیق دو شاهد مستقل اختلاف نظر داوران را کاهش داد.",
          "بازخورد انفرادی برای تنظیم برنامه تمرین مفید بود.",
        ][i],
        toolIssues:
          code === "H1" && i === 0
            ? [
                {
                  toolId: ids["tool:2"],
                  description: "برای جمع‌بندی بحث گروهی پنج دقیقه به زمان تمرین اضافه شود.",
                },
              ]
            : [],
      }),
    );
  }
  await change("closed");
}
