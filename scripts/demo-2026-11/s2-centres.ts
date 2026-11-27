/**
 * Stage 2 — competency models and assessment centres. DEMO models (approved with a demo
 * resolution) on the real entry paths; three centres run end to end through the centre services:
 * team → exercises → nominations → present → running → three rating sheets → integration →
 * finalize → quality review → closed; plus one planned centre without participants.
 */
import { computeResults } from "../../modules/assessment-ratings/results";
import { searchKey } from "../../lib/normalize";
import { adminUser, app } from "../scenario/common";
import { CENTRES, DEMO_COMPS, LID, MODELS, NOTE, P, SCORES, recommendationFor, type PersonKey } from "./data";
import { personId, type Ctx } from "./s1-org";

export async function stage2(ctx: Ctx, log: (s: string) => void) {
  const db = await app();
  const user = await adminUser();
  const { competencySchema } = await import("../../modules/competencies/schema");
  const { competencyService } = await import("../../modules/competencies/service");
  const MS = await import("../../modules/competency-models/schema");
  const { competencyModelService } = await import("../../modules/competency-models/service");
  const { changeModelStatus } = await import("../../modules/competency-models/workflow");
  const { assessorSchema } = await import("../../modules/assessors/schema");
  const { assessorService } = await import("../../modules/assessors/service");
  const { assessmentToolSchema } = await import("../../modules/assessment-tools/schema");
  const { assessmentToolService } = await import("../../modules/assessment-tools/service");
  const C = await import("../../modules/assessment-centers/schema");
  const { centerService, saveTeam, saveExercises } = await import("../../modules/assessment-centers/service");
  const { candidateSchema } = await import("../../modules/assessment-candidates/schema");
  const { candidateService } = await import("../../modules/assessment-candidates/service");
  const R = await import("../../modules/assessment-ratings/schema");
  const { getSheet, saveSheet } = await import("../../modules/assessment-ratings/service");
  const { getIntegration, saveIntegration } = await import("../../modules/assessment-ratings/integration");
  const { reviewSchema } = await import("../../modules/center-reviews/schema");
  const { reviewService } = await import("../../modules/center-reviews/service");

  // Demo-only competencies + lookups of the real catalogue.
  for (const c of DEMO_COMPS) {
    const r = await competencyService.create(user, competencySchema.parse({
      name: c.name, code: `${P}-${c.key.toUpperCase()}`, category: c.category, scoring: c.scoring, description: NOTE, sortOrder: 9000,
    }));
    await db.competency.update({ where: { id: r.id }, data: { legacyId: `${LID}comp-${c.key}` } });
    ctx[`comp:${c.key}`] = r.id;
  }
  const catalogue = new Map((await db.competency.findMany({ select: { id: true, name: true } })).map((c) => [searchKey(c.name), c.id]));
  const compOf = (i: { title?: string; demo?: string }) => (i.demo ? ctx[`comp:${i.demo}`]! : catalogue.get(searchKey(i.title!))!);
  const scoringOf = new Map((await db.competency.findMany({ select: { id: true, scoring: true, category: true } })).map((c) => [c.id, c]));

  // DEMO models: entry-path specific, one level; approved with a demo resolution.
  for (const m of MODELS) {
    const missing = m.items.filter((i) => !compOf(i));
    if (missing.length) throw new Error(`catalogue competency missing: ${missing.map((i) => i.title).join(", ")} (run scripts/import-competencies.ts)`);
    const model = await competencyModelService.create(user, MS.competencyModelSchema.parse({
      name: m.name,
      familyId: (await db.jobFamily.findFirstOrThrow({ where: { name: m.family } })).id,
      levels: [m.level],
      entryPathId: (await db.assignmentEntryPath.findFirstOrThrow({ where: { name: m.program } })).id,
      description: `${NOTE}. انتظارها نمایشی‌اند.`,
      items: m.items.map((i) => ({ competencyId: compOf(i), expectedScore: i.expected, weight: 1, isRequired: true })),
    }));
    await changeModelStatus(model.id, MS.modelStatusActionSchema.parse({
      action: "approve", approvedAt: "1405/06/20", approvalRef: `${P} — مصوبه‌ی نمایشی (${NOTE})`,
    }));
    ctx[`model:${m.key}`] = model.id;
  }

  // Assessor and tool banks.
  const demoAssessorUser = await db.user.findFirst({ where: { roleSlug: "assessor", mobile: "09120000004" } });
  const assessors = [
    { key: "a1", firstName: "ارزیاب یکم", lastName: `(${P})`, expertise: ["general", "specialized"], userId: demoAssessorUser?.id ?? null, role: "lead" },
    { key: "a2", firstName: "ارزیاب دوم", lastName: `(${P})`, expertise: ["general", "specialized"], isExternal: true, organization: `${P} — مؤسسه‌ی نمایشی`, role: "assessor" },
    { key: "a3", firstName: "روانشناس", lastName: `(${P})`, expertise: ["psychological"], psychApprovedAt: "1405/01/15", role: "psychologist" },
  ];
  for (const a of assessors) {
    const r = await assessorService.create(user, assessorSchema.parse({ ...a, notes: NOTE }));
    await db.assessor.update({ where: { id: r.id }, data: { legacyId: `${LID}assessor-${a.key}` } });
    ctx[`assessor:${a.key}`] = r.id;
  }
  const tools = [
    { key: "case", name: `${P} — موردکاوی فردی`, method: "case_study", format: "individual", groups: ["general"] },
    { key: "group", name: `${P} — بحث گروهی`, method: "group_discussion", format: "group", groups: ["general"] },
    { key: "interview", name: `${P} — مصاحبه‌ی تخصصی`, method: "interview_structured", format: "individual", groups: ["specialized"] },
    { key: "psych", name: `${P} — آزمون‌های روانشناختی`, method: "test", format: "individual", groups: ["psychological"] },
  ];
  for (const t of tools) {
    const r = await assessmentToolService.create(user, assessmentToolSchema.parse({ name: t.name, method: t.method, format: t.format, description: NOTE, competencyIds: [] }));
    await db.assessmentTool.update({ where: { id: r.id }, data: { legacyId: `${LID}tool-${t.key}` } });
    ctx[`tool:${t.key}`] = r.id;
  }

  const lines: string[] = [];
  for (const c of CENTRES) {
    const m = MODELS.find((x) => x.key === c.model)!;
    const items = m.items.map(compOf);
    const input = {
      code: c.code, title: c.title, entryPathId: (await db.assignmentEntryPath.findFirstOrThrow({ where: { name: m.program } })).id,
      executor: "مرکز رشد و توسعه مدیریت", venue: `تهران — سالن کانون (${P})`, startDate: c.start, endDate: c.end,
      status: "planned", centerWeight: 60, psychologyWeight: 40, description: NOTE,
    };
    const center = await centerService.create(user, C.centerSchema.parse(input));
    await db.assessmentCenter.update({ where: { id: center.id }, data: { legacyId: `${LID}centre-${c.key}` } });
    ctx[`centre:${c.key}`] = center.id;
    await saveTeam(center.id, C.teamSchema.parse({ members: assessors.map((a) => ({ assessorId: ctx[`assessor:${a.key}`], role: a.role })) }));
    const inTool = (k: string) => items.filter((id) => tools.find((t) => t.key === k)!.groups.includes(scoringOf.get(id)!.category));
    await saveExercises(center.id, C.exercisesSchema.parse({
      exercises: tools.map((t) => ({ toolId: ctx[`tool:${t.key}`], sessionDate: t.key === "psych" ? c.end : c.start, competencyIds: inTool(t.key) })),
    }));
    const targetTitle = await db.jobTitle.findFirstOrThrow({ where: { name: m.target, family: { name: m.family } } });

    for (const k of c.people) {
      const cin = {
        centerId: center.id, personId: personId(ctx, k), targetJobTitleId: targetTitle.id, targetUnitId: ctx.company,
        nominatingUnitId: ctx.company, nominationLetterNo: `${P}/${c.key}/${k}`, nominationLetterDate: c.start, status: "nominated",
        note: NOTE, assessors: assessors.map((a) => ({ assessorId: ctx[`assessor:${a.key}`] })),
      };
      const cand = await candidateService.create(user, candidateSchema.parse(cin));
      await db.assessmentCandidate.update({ where: { id: cand.id }, data: { legacyId: `${LID}cand-${c.key}-${k}` } });
      for (const status of ["invited", "present"]) await candidateService.update(user, cand.id, candidateSchema.parse({ ...cin, status }));
      ctx[`cand:${c.key}:${k}`] = cand.id;
    }
    await centerService.update(user, center.id, C.centerSchema.parse({ ...input, status: "running" }));

    // Raw ratings: a1 −2, a2 +2 on behavioural exercises; the psychologist rates the tests.
    const scored = items.filter((id) => scoringOf.get(id)!.scoring === "scored");
    for (const k of c.people) {
      const target = new Map(scored.map((id, i) => [id, SCORES[c.key]![k]![i]!]));
      const cid = ctx[`cand:${c.key}:${k}`]!;
      for (const a of assessors) {
        const sheet = await getSheet(cid, ctx[`assessor:${a.key}`]!);
        const ratings = sheet.exercises.flatMap((e) => {
          const psychEx = e.toolName.includes("روانشناختی");
          if ((a.key === "a3") !== psychEx) return [];
          return e.competencies.map((comp) => {
            const s = scoringOf.get(comp.id)!.scoring;
            if (s === "gate") return { exerciseId: e.id, competencyId: comp.id, score: null, passed: true, evidence: `بدون نشانه‌ی بالینی (${P})` };
            const base = target.get(comp.id)!;
            const score = a.key === "a3" ? base : Math.max(0, Math.min(100, base + (a.key === "a1" ? -2 : 2)));
            return { exerciseId: e.id, competencyId: comp.id, score, passed: null, evidence: `${P} — رفتار مشاهده‌شده در «${e.toolName}»` };
          });
        });
        await saveSheet(cid, ctx[`assessor:${a.key}`]!, R.ratingSheetSchema.parse({ ratings }));
      }
    }
    await centerService.update(user, center.id, C.centerSchema.parse({ ...input, status: "integration" }));

    for (const k of c.people) {
      const cid = ctx[`cand:${c.key}:${k}`]!;
      const view = await getIntegration(cid);
      const its = view.items.map((i) => ({
        competencyId: i.id,
        consensusScore: i.scoring === "scored" ? Math.round(i.raw.average ?? 0) : null,
        passed: i.scoring === "gate" ? i.raw.passVotes > 0 && i.raw.passVotes >= i.raw.failVotes : null,
      }));
      const res = computeResults(
        view.items.map((i, n) => ({ category: i.category, scoring: i.scoring, weight: i.weight, consensusScore: its[n]!.consensusScore, passed: its[n]!.passed })),
        view.weights,
      );
      const recommendation = res.gatePassed === false ? "reject" : recommendationFor(res.finalScore!);
      const gaps = view.items
        .map((i, n) => ({ name: i.name, gap: (i.expectedScore ?? 0) - (its[n]!.consensusScore ?? i.expectedScore ?? 0) }))
        .filter((g) => g.gap !== 0);
      await saveIntegration(cid, R.integrationSchema.parse({
        items: its, developabilityScore: 70, recommendation,
        strengths: gaps.filter((g) => g.gap < 0).map((g) => g.name).slice(0, 3).join("، ") || "—",
        developmentAreas: gaps.filter((g) => g.gap > 0).sort((a, b) => b.gap - a.gap).map((g) => g.name).slice(0, 3).join("، ") || "—",
        growthCenterOpinion: `جمع‌بندی نمایشی جلسه‌ی یکپارچه‌سازی — ${NOTE}`,
        finalize: true,
      }), user);
      lines.push(`${c.code} · ${k}: نهایی ${res.finalScore} · ${recommendation}`);
    }

    const criteria = await db.centerReviewCriterion.findMany({ where: { isActive: true } });
    await reviewService.create(user, reviewSchema.parse({
      centerId: center.id, respondentType: "observer", respondentName: `ناظر کیفیت (${P})`, reviewedAt: c.end,
      comment: NOTE, scores: criteria.map((k, i) => ({ criterionId: k.id, score: Math.max(1, k.maxScore - (i % 3)) })),
      toolIssues: c.key === "am" ? [{ toolId: ctx["tool:group"], description: `${P} — زمان بحث گروهی کم بود` }] : [],
    }));
    await centerService.update(user, center.id, C.centerSchema.parse({ ...input, status: "closed" }));
  }

  // A planned centre without participants (status variety on the centres list).
  const planned = await centerService.create(user, C.centerSchema.parse({
    code: `${P}-AM-02`, title: `${P} — کانون انتصابات مدیریتی، دوره‌ی بعد (نمایشی، برنامه‌ریزی‌شده)`,
    entryPathId: (await db.assignmentEntryPath.findFirstOrThrow({ where: { name: "کانون انتصابات مدیریتی" } })).id,
    startDate: "1405/10/15", endDate: "1405/10/16", status: "planned", description: NOTE,
  }));
  await db.assessmentCenter.update({ where: { id: planned.id }, data: { legacyId: `${LID}centre-am-02` } });
  ctx["centre:am-02"] = planned.id;
  log(`کانون‌ها: ${CENTRES.length} کانون بسته‌شده + ۱ برنامه‌ریزی‌شده؛ ${lines.length} نتیجه‌ی نهایی\n   ${lines.join("\n   ")}`);
}

export const candidateOf = (ctx: Ctx, centre: string, k: PersonKey) => ctx[`cand:${centre}:${k}`]!;
