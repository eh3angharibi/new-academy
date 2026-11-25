/**
 * Stage 3 (and 5a) — «کانون ارزیابی»: one centre end to end, through the centre pages' services:
 * centre (planned) → team → exercises → nominations → invited → present → running → three rating
 * sheets → integration (consensus, gate, recommendation) → finalize → quality forms → closed.
 */
import { computeResults } from "../../modules/assessment-ratings/results";
import { adminUser, app, recommendationFor, rnd, say, T, TAG, type Ctx } from "./common";
import { COMPETENCIES, TOOLS } from "./s2-competency";

export type Rater = (exercise: string, comp: string) => number;
export type Nominee = { key: string; personId: string; unitId: string; letter: string; rate: Rater; spread: number; notes: Record<string, string> };

export async function runCentre(ctx: Ctx, c: {
  key: string; code: string; title: string; start: string; end: string; letterDate: string; nominees: Nominee[];
}) {
  const db = await app();
  const user = await adminUser();
  const C = await import("../../modules/assessment-centers/schema");
  const { centerService, saveTeam, saveExercises } = await import("../../modules/assessment-centers/service");
  const { candidateSchema } = await import("../../modules/assessment-candidates/schema");
  const { candidateService } = await import("../../modules/assessment-candidates/service");
  const { ratingSheetSchema, integrationSchema } = await import("../../modules/assessment-ratings/schema");
  const { getSheet, saveSheet } = await import("../../modules/assessment-ratings/service");
  const { getIntegration, saveIntegration } = await import("../../modules/assessment-ratings/integration");
  const { reviewSchema } = await import("../../modules/center-reviews/schema");
  const { reviewService } = await import("../../modules/center-reviews/service");
  const path = await db.assignmentEntryPath.findFirstOrThrow({ where: { name: "کانون انتصابات مدیریتی" } });

  // Centre (planned), team, exercise × competency matrix.
  const centerInput = {
    code: c.code, title: c.title, entryPathId: path.id, executor: "مرکز رشد و توسعه مدیریت",
    venue: `تهران — سالن کانون مرکز ${TAG}`, startDate: c.start, endDate: c.end, status: "planned",
    centerWeight: 60, psychologyWeight: 40, description: `کانون تستی سناریوی کامل ${TAG}`,
  };
  const center = await centerService.create(user, C.centerSchema.parse(centerInput));
  await db.assessmentCenter.update({ where: { id: center.id }, data: { legacyId: `${T}centre-${c.key}` } });
  ctx[`centre:${c.key}`] = center.id;
  const raters = ["a1", "a2", "a3"].map((k) => ({ key: k, id: ctx[`assessor:${k}`]! }));
  await saveTeam(center.id, C.teamSchema.parse({
    members: [...raters.map((r) => ({ assessorId: r.id, role: ctx[`role:${r.key}`] }))],
  }));
  await saveExercises(center.id, C.exercisesSchema.parse({
    exercises: TOOLS.map((t) => ({
      toolId: ctx[`tool:${t.key}`], sessionDate: t.key === "psych" ? c.end : c.start,
      competencyIds: t.comps.map((k) => ctx[`comp:${k}`]),
    })),
  }));
  const exKey = new Map((await db.assessmentCenterExercise.findMany({ where: { centerId: center.id } }))
    .map((e) => [e.id, TOOLS.find((t) => ctx[`tool:${t.key}`] === e.toolId)!.key as string]));
  const compKey = new Map(COMPETENCIES.map((k) => [ctx[`comp:${k.key}`]!, k]));
  say(`${c.title}: تعریف کانون`, "کانون ارزیابی ← کانون جدید، سپس «تعیین تیم» و «تعیین تمرین‌ها»", [
    `کد ${c.code}، نحوه‌ی ورود «کانون انتصابات مدیریتی»، ${c.start} تا ${c.end}، فرمول ۶۰٪ کانون + ۴۰٪ روانشناسی`,
    "تیم: سرارزیاب، ارزیاب، روانشناس · ۴ تمرین با ماتریس تمرین × شایستگی از بانک ابزار",
  ]);

  // Nominations → invited → present (each status change is a report-card event).
  const cands: { n: Nominee; id: string; input: Record<string, unknown> }[] = [];
  for (const n of c.nominees) {
    const input = {
      centerId: center.id, personId: n.personId, targetJobTitleId: ctx.titleHead, targetUnitId: ctx.centerUnit,
      nominatingUnitId: n.unitId, nominationLetterNo: n.letter, nominationLetterDate: c.letterDate, status: "nominated",
      assessors: raters.map((r) => ({ assessorId: r.id, hasConflict: false })),
    };
    const cand = await candidateService.create(user, candidateSchema.parse(input));
    await db.assessmentCandidate.update({ where: { id: cand.id }, data: { legacyId: `${T}cand-${c.key}-${n.key}` } });
    for (const status of ["invited", "present"]) {
      input.status = status;
      await candidateService.update(user, cand.id, candidateSchema.parse(input));
    }
    cands.push({ n, id: cand.id, input });
    ctx[`cand:${c.key}:${n.key}`] = cand.id;
  }
  centerInput.status = "running";
  await centerService.update(user, center.id, C.centerSchema.parse(centerInput));
  say(`${c.title}: معرفی و حضور`, "صفحه‌ی کانون ← معرفی شرکت‌کننده (سمت هدف، معرفی‌کننده، نامه، ارزیابان، اعلام تعارض منافع)", [
    ...c.nominees.map((n) => `معرفی برای «رئیس مرکز رشد» با نامه‌ی ${n.letter} ← دعوت‌شده ← حاضر`),
    "مدل شایستگی سمت هدف هنگام معرفی خودکار پیدا و برای این فرد ثابت (snapshot) شد",
    "وضعیت کانون: برنامه‌ریزی‌شده ← در حال اجرا (ثبت نمره فقط در این وضعیت باز است)",
  ]);

  // Rating sheets: a1 and a2 rate the behavioural exercises, a3 (psychologist) the tests.
  for (const { n, id } of cands) {
    const base = new Map<string, number>();
    for (const r of raters) {
      const sheet = await getSheet(id, r.id);
      const ratings = sheet.exercises.flatMap((e) => {
        const ex = exKey.get(e.id)!;
        if ((r.key === "a3") !== (ex === "psych")) return [];
        return e.competencies.map((k) => {
          const def = compKey.get(k.id)!;
          if (def.scoring === "gate") return { exerciseId: e.id, competencyId: k.id, score: null, passed: true, evidence: "بدون نشانه‌ی بالینی" };
          const cell = `${ex}:${def.key}`;
          if (!base.has(cell)) base.set(cell, n.rate(ex, def.key));
          const v = Math.max(0, Math.min(10, base.get(cell)! + (n.spread ? rnd(-n.spread, n.spread) : 0)));
          return def.scoring === "descriptive"
            ? { exerciseId: e.id, competencyId: k.id, score: null, passed: null, evidence: n.notes[def.key] ?? `توصیف: ${v} از ۱۰` }
            : { exerciseId: e.id, competencyId: k.id, score: v * 10, passed: null, evidence: `رفتار مشاهده‌شده در ${e.toolName}` };
        });
      });
      await saveSheet(id, r.id, ratingSheetSchema.parse({ ratings }));
    }
  }
  centerInput.status = "integration";
  await centerService.update(user, center.id, C.centerSchema.parse(centerInput));
  say(`${c.title}: برگه‌های نمره`, "صفحه‌ی شرکت‌کننده ← برگه‌ی نمره‌ی هر ارزیاب (یا پنل ارزیاب /assessor)", [
    "مریم صالحی و علی کرمانی: موردکاوی، بحث گروهی، مصاحبه (نمره‌ی ۰ تا ۱۰۰ + شواهد رفتاری)",
    "سارا نیک‌پور: آزمون‌ها (نمره، قبول/رد دروازه‌ی سلامت روان، توصیف شخصیت)",
    "وضعیت کانون: در حال اجرا ← جلسه‌ی یکپارچه‌سازی",
  ]);

  // Integration: consensus = rounded raw mean; gate by votes; recommendation from the result.
  const lines: string[] = [];
  for (const { n, id } of cands) {
    const view = await getIntegration(id);
    const items = view.items.map((i) => ({
      competencyId: i.id,
      consensusScore: i.scoring === "scored" ? Math.round(i.raw.average ?? 0) : null,
      passed: i.scoring === "gate" ? i.raw.passVotes >= i.raw.failVotes && i.raw.passVotes > 0 : null,
      note: i.scoring === "descriptive" ? (n.notes[compKey.get(i.id)!.key] ?? "توصیفی") : null,
    }));
    const result = computeResults(
      view.items.map((i, x) => ({ category: i.category, scoring: i.scoring, weight: i.weight, consensusScore: items[x]!.consensusScore, passed: items[x]!.passed })),
      view.weights,
    );
    const recommendation = result.gatePassed === false ? "reject" : recommendationFor(result.finalScore!);
    const ranked = view.items.filter((i) => i.scoring === "scored").map((i, x) => ({ name: i.name, gap: (i.expectedScore ?? 0) - (items.find((y) => y.competencyId === i.id)!.consensusScore ?? 0), x }));
    await saveIntegration(id, integrationSchema.parse({
      items, developabilityScore: rnd(6, 9) * 10, recommendation,
      strengths: ranked.filter((r) => r.gap <= 0).map((r) => r.name).slice(0, 4).join("، ") || "—",
      developmentAreas: ranked.filter((r) => r.gap > 0).sort((a, b) => b.gap - a.gap).map((r) => r.name).slice(0, 4).join("، ") || "—",
      growthCenterOpinion: recommendation === "develop" ? "ورود به مسیر یادگیری برای گپ‌های اصلی و سنجش مجدد" : "واجد شرایط صدور گواهینامه",
      centerExpertOpinion: `جمع‌بندی تستی ${c.code}`,
      finalize: true,
    }), user);
    const name = n.key === "ehsan" ? "احسان غریبی" : "مهدی فرهادی";
    ctx[`rec:${c.key}:${n.key}`] = recommendation;
    lines.push(`${name}: کانون ${result.centerScore} · روانشناسی ${result.psychologyScore} · نهایی ${result.finalScore} · دروازه ${result.gatePassed ? "قبول" : "—"} · ${recommendation}`);
  }
  say(`${c.title}: جلسه‌ی یکپارچه‌سازی و نهایی‌سازی`, "صفحه‌ی شرکت‌کننده ← یکپارچه‌سازی (نمره‌ی توافقی، دروازه، توصیه، نظرها) ← نهایی‌سازی", lines);

  // Quality forms: observer, an assessor and a candidate.
  const criteria = await db.centerReviewCriterion.findMany({ where: { isActive: true } });
  const review = (v: Record<string, unknown>) => reviewService.create(user, reviewSchema.parse({
    centerId: center.id, reviewedAt: c.end, comment: "فرم کیفیت تستی",
    scores: criteria.map((k) => ({ criterionId: k.id, score: rnd(6, k.maxScore) })), ...v,
  }));
  await review({ respondentType: "observer", respondentName: `ناظر کیفیت ${TAG}`,
    toolIssues: [{ toolId: ctx["tool:group"], description: "زمان بحث گروهی برای ۴ شایستگی کم بود" }] });
  await review({ respondentType: "assessor", assessorId: ctx["assessor:a2"] });
  await review({ respondentType: "candidate", candidateId: cands[0]!.id });
  centerInput.status = "closed";
  await centerService.update(user, center.id, C.centerSchema.parse(centerInput));
  say(`${c.title}: ارزیابی کیفیت و بستن کانون`, "صفحه‌ی کانون ← ثبت فرم کیفیت (ناظر / ارزیاب / شرکت‌کننده) ← ویرایش: بسته‌شده", [
    `۳ فرم کیفیت روی ${criteria.length} معیار، یک نارسایی ابزار (بحث گروهی) برای بازنگری ابزار`,
    "وضعیت کانون: یکپارچه‌سازی ← بسته‌شده",
  ]);
}

export async function stage3(ctx: Ctx) {
  // احسان: the scores of the brief (out of 10); personality is descriptive, mental health a gate.
  const EHSAN: Record<string, number> = {
    "case:negotiation": 8, "case:persuasion": 7, "case:planning": 6, "case:analysis": 10,
    "group:negotiation": 3, "group:persuasion": 5, "group:planning": 4, "group:analysis": 6,
    "interview:solutions": 7, "interview:contracts": 9, "interview:erp-risk": 8, "interview:rollout": 9, "interview:values": 7, "interview:fit": 7,
    "psych:cognitive": 5, "psych:individual": 3, "psych:value-index": 6, "psych:personality": 5,
  };
  const { stage } = await import("./common");
  stage("مرحله‌ی ۳ — کانون ارزیابی اول (مهر ۱۴۰۴)");
  await runCentre(ctx, {
    key: "c1", code: "SCN-AC-01", title: `کانون انتصابات مدیریتی ۱۴۰۴ ${TAG}`,
    start: "1404/07/12", end: "1404/07/13", letterDate: "1404/06/29",
    nominees: [
      { key: "ehsan", personId: ctx.ehsan!, unitId: ctx.centerUnit!, letter: "۱۴۰۴/ت/۱۰۱", spread: 0,
        rate: (ex, k) => EHSAN[`${ex}:${k}`] ?? 6,
        notes: { personality: "برون‌گرا، دقیق؛ در فشار گروهی محتاط (۵ از ۱۰)", fit: "آشنا با فرهنگ مرکز؛ تناسب بالا" } },
      { key: "mehdi", personId: ctx.mehdi!, unitId: ctx.mehdiCompany!, letter: "۱۴۰۴/ه/۲۲", spread: 1,
        rate: () => rnd(7, 9),
        notes: { personality: "قاطع و نتیجه‌گرا", fit: "از هلدینگ دیگر؛ نیاز به آشنایی با مرکز" } },
    ],
  });
}
