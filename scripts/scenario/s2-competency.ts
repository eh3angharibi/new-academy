/**
 * Stage 2 — «شایستگی»: competencies with indicators → competency model (family × level) →
 * approval → assessor bank → tool bank. The model is what ties competencies to a post: a post's
 * job title has a family and a level, and the approved model of that family × level applies.
 */
import { adminUser, app, say, stage, T, TAG, type Ctx } from "./common";

export type CompDef = {
  key: string; name: string; category: string; scoring: "scored" | "gate" | "descriptive";
  expected: number | null; weight: number; indicators: string[];
};

export const COMPETENCIES: CompDef[] = [
  { key: "negotiation", name: "اصول و فنون مذاکره", category: "general", scoring: "scored", expected: 70, weight: 2,
    indicators: ["منافع طرفین را پیش از مذاکره تحلیل می‌کند", "در مواجهه با مخالفت، راه‌حل برد-برد پیشنهاد می‌دهد"] },
  { key: "persuasion", name: "ارتباطات شفاهی متقاعدکننده", category: "general", scoring: "scored", expected: 70, weight: 1,
    indicators: ["ایده‌ها را روشن و مستدل بیان می‌کند", "مخاطب را با شواهد قانع می‌کند"] },
  { key: "planning", name: "برنامه‌ریزی و سازماندهی", category: "general", scoring: "scored", expected: 70, weight: 2,
    indicators: ["اولویت‌ها و زمان‌بندی را مشخص می‌کند", "منابع را متناسب با اهداف تخصیص می‌دهد"] },
  { key: "analysis", name: "تحلیل مسئله", category: "general", scoring: "scored", expected: 70, weight: 1,
    indicators: ["ریشه‌ی مسئله را از نشانه‌ها جدا می‌کند", "داده‌ها را برای نتیجه‌گیری به کار می‌گیرد"] },
  { key: "solutions", name: "تحلیل و ارزیابی راهکارها", category: "specialized", scoring: "scored", expected: 75, weight: 1,
    indicators: ["گزینه‌ها را با معیارهای روشن مقایسه می‌کند"] },
  { key: "contracts", name: "مدیریت قرارداد و الزامات حقوقی-فنی", category: "specialized", scoring: "scored", expected: 75, weight: 1,
    indicators: ["الزامات حقوقی و فنی قرارداد را پایش می‌کند"] },
  { key: "erp-risk", name: "مدیریت ریسک فنی و عملیاتی ERP", category: "specialized", scoring: "scored", expected: 75, weight: 1,
    indicators: ["ریسک‌های پیاده‌سازی ERP را شناسایی و اولویت‌بندی می‌کند"] },
  { key: "rollout", name: "برنامه‌ریزی و مدیریت پیاده‌سازی", category: "specialized", scoring: "scored", expected: 75, weight: 1,
    indicators: ["فازهای پیاده‌سازی را با نقاط کنترل تعریف می‌کند"] },
  { key: "values", name: "پایبندی به ارزش‌های سازمانی", category: "organizational", scoring: "scored", expected: 70, weight: 1,
    indicators: ["تصمیم‌ها را با ارزش‌ها و مأموریت بنیاد هم‌راستا می‌کند"] },
  { key: "cognitive", name: "ارزیابی شناختی", category: "psychological", scoring: "scored", expected: 60, weight: 1, indicators: [] },
  { key: "individual", name: "ارزیابی فردی", category: "psychological", scoring: "scored", expected: 60, weight: 1, indicators: [] },
  { key: "value-index", name: "شاخص‌های ارزش‌محور", category: "psychological", scoring: "scored", expected: 60, weight: 1, indicators: [] },
  { key: "personality", name: "ارزیابی شخصیت", category: "psychological", scoring: "descriptive", expected: null, weight: 1,
    indicators: ["تیپ و ویژگی‌های شخصیتی؛ توصیفی، در نمره اثر ندارد"] },
  { key: "mental-health", name: "ارزیابی سلامت روان", category: "psychological", scoring: "gate", expected: null, weight: 1,
    indicators: ["دروازه‌ی قبول/رد: رد شدن یعنی «عدم تأیید» بدون توجه به نمره"] },
  { key: "fit", name: "تناسب با بافتار سازمان مقصد", category: "org_context", scoring: "descriptive", expected: null, weight: 1,
    indicators: ["تناسب با فرهنگ و اقتضائات واحد مقصد (توصیفی)"] },
];

/** Exercise → competency keys (the tool bank's default matrix). */
export const TOOLS = [
  { key: "case", name: `تمرین فردی — موردکاوی ${TAG}`, method: "case_study", format: "individual", difficulty: "challenging", minutes: 90,
    comps: ["negotiation", "persuasion", "planning", "analysis"] },
  { key: "group", name: `تمرین گروهی — بحث گروهی ${TAG}`, method: "group_discussion", format: "group", difficulty: "challenging", minutes: 60,
    comps: ["negotiation", "persuasion", "planning", "analysis"] },
  { key: "interview", name: `مصاحبه‌ی تخصصی ساختاریافته ${TAG}`, method: "interview_structured", format: "individual", difficulty: "simple", minutes: 60,
    comps: ["solutions", "contracts", "erp-risk", "rollout", "values", "fit"] },
  { key: "psych", name: `مجموعه آزمون‌های روانشناختی ${TAG}`, method: "test", format: "individual", difficulty: "simple", minutes: 120,
    comps: ["cognitive", "individual", "value-index", "personality", "mental-health"] },
] as const;

export async function stage2(ctx: Ctx) {
  stage("مرحله‌ی ۲ — شایستگی‌ها، مدل شایستگی، بانک ارزیابان و بانک ابزار");
  const db = await app();
  const user = await adminUser();
  const { competencySchema } = await import("../../modules/competencies/schema");
  const { competencyService } = await import("../../modules/competencies/service");
  const { competencyModelSchema, modelStatusActionSchema } = await import("../../modules/competency-models/schema");
  const { competencyModelService } = await import("../../modules/competency-models/service");
  const { changeModelStatus, resolveCompetencyModel } = await import("../../modules/competency-models/workflow");
  const { assessorSchema } = await import("../../modules/assessors/schema");
  const { assessorService } = await import("../../modules/assessors/service");
  const { assessmentToolSchema } = await import("../../modules/assessment-tools/schema");
  const { assessmentToolService } = await import("../../modules/assessment-tools/service");

  const scale = await db.ratingScale.findFirstOrThrow({ where: { isDefault: true }, include: { levels: { orderBy: { sortOrder: "asc" } } } });
  say("مقیاس سطح‌بندی", "شایستگی‌ها ← مقیاس‌ها (از قبل: مقیاس پیش‌فرض)", [
    `«${scale.name}»: ${scale.levels.map((l) => `${l.title} از ${l.minScore}`).join("، ")}`,
  ]);

  for (const [i, c] of COMPETENCIES.entries()) {
    const r = await competencyService.create(user, competencySchema.parse({
      name: c.name, code: `SCN-C${String(i + 1).padStart(2, "0")}`, category: c.category, scoring: c.scoring,
      description: `شایستگی تستی سناریو ${TAG}`, indicators: c.indicators.map((text) => ({ text })), sortOrder: i + 1,
    }));
    await db.competency.update({ where: { id: r.id }, data: { legacyId: `${T}comp-${c.key}` } });
    ctx[`comp:${c.key}`] = r.id;
  }
  say("کاتالوگ شایستگی (۱۵ شایستگی)", "شایستگی‌ها ← شایستگی جدید (دسته، نحوه‌ی سنجش، شاخص‌های رفتاری)", [
    "عمومی: مذاکره، ارتباطات متقاعدکننده، برنامه‌ریزی، تحلیل مسئله (نمره‌دار)",
    "تخصصی: تحلیل راهکارها، مدیریت قرارداد، ریسک ERP، مدیریت پیاده‌سازی (نمره‌دار)",
    "سازمانی: پایبندی به ارزش‌های سازمانی (نمره‌دار)",
    "روانشناختی: شناختی، فردی، ارزش‌محور (نمره‌دار) · شخصیت (توصیفی) · سلامت روان (دروازه)",
    "بافتار سازمانی: تناسب با سازمان مقصد (توصیفی)",
  ]);

  const model = await competencyModelService.create(user, competencyModelSchema.parse({
    name: `مدل شایستگی مدیریت عامل — ارشد و میانی ${TAG}`, familyId: ctx.familyCeo, levels: [1, 2],
    description: "انتظار هر شایستگی برای مدیران گروه مدیریت عامل",
    items: COMPETENCIES.map((c) => ({
      competencyId: ctx[`comp:${c.key}`], expectedScore: c.expected, weight: c.weight, isRequired: c.scoring !== "descriptive",
    })),
  }));
  await changeModelStatus(model.id, modelStatusActionSchema.parse({
    action: "approve", approvedAt: "1404/06/01", approvalRef: `مصوبه‌ی کمیته‌ی عالی مدیریت عامل ۱۴۰۴/۰۳ ${TAG}`,
  }));
  ctx.model = model.id;
  const resolved = await resolveCompetencyModel({ familyId: ctx.familyCeo, level: 1, entryPathId: null });
  say("مدل شایستگی و تأیید آن", "شایستگی‌ها ← مدل‌های شایستگی ← مدل جدید، سپس «تأیید»", [
    "دامنه: گروه «مدیریت عامل» × سطوح ارشد و میانی؛ نحوه‌ی ورود: عمومی",
    "انتظار: عمومی ۷۰ (مذاکره و برنامه‌ریزی وزن ۲)، تخصصی ۷۵، سازمانی ۷۰، روانشناختی ۶۰؛ دروازه و توصیفی بدون نمره",
    "تأیید ۱۴۰۴/۰۶/۰۱ ← نسخه‌ی ۱ قفل شد (تغییر بعدی = نسخه‌ی جدید)",
    `پست «رئیس مرکز رشد» (مدیریت عامل · ارشد) ← مدل منطبق: ${resolved?.name ?? "—"}`,
  ]);

  const demoAssessor = await db.user.findFirst({ where: { roleSlug: "assessor" } });
  const ASSESSORS = [
    { key: "a1", firstName: "مریم", lastName: `صالحی ${TAG}`, expertise: ["general", "specialized", "organizational"], userId: demoAssessor?.id ?? null, role: "lead", mobile: "09129990011" },
    { key: "a2", firstName: "علی", lastName: `کرمانی ${TAG}`, expertise: ["general", "specialized"], isExternal: true, organization: "دانشگاه تهران", role: "assessor", mobile: "09129990012" },
    { key: "a3", firstName: "سارا", lastName: `نیک‌پور ${TAG}`, expertise: ["psychological"], psychApprovedAt: "1404/02/01", role: "psychologist", mobile: "09129990013" },
  ];
  for (const a of ASSESSORS) {
    const r = await assessorService.create(user, assessorSchema.parse({ ...a, notes: "ارزیاب تستی سناریو" }));
    await db.assessor.update({ where: { id: r.id }, data: { legacyId: `${T}assessor-${a.key}` } });
    ctx[`assessor:${a.key}`] = r.id;
    ctx[`role:${a.key}`] = a.role;
  }
  say("بانک ارزیابان", "کانون ارزیابی ← بانک ارزیابان ← ارزیاب جدید (تخصص، داخلی/بیرونی، تأیید روانشناسی، حساب کاربری)", [
    `مریم صالحی — داخلی، عمومی/تخصصی/سازمانی؛ متصل به حساب «ارزیاب نمونه» (${demoAssessor?.mobile ?? "—"}) برای پنل ارزیاب`,
    "علی کرمانی — بیرونی (دانشگاه تهران)، عمومی/تخصصی",
    "سارا نیک‌پور — روانشناس، تأیید کارگروه روانشناسی ۱۴۰۴/۰۲/۰۱",
  ]);

  for (const [i, t] of TOOLS.entries()) {
    const r = await assessmentToolService.create(user, assessmentToolSchema.parse({
      name: t.name, method: t.method, format: t.format, difficulty: t.difficulty, durationMinutes: t.minutes,
      description: "ابزار تستی سناریو", competencyIds: t.comps.map((k) => ctx[`comp:${k}`]), sortOrder: i + 1,
    }));
    await db.assessmentTool.update({ where: { id: r.id }, data: { legacyId: `${T}tool-${t.key}` } });
    ctx[`tool:${t.key}`] = r.id;
  }
  say("بانک ابزار و تمرین", "کانون ارزیابی ← بانک ابزار ← ابزار جدید (روش، فردی/گروهی، دشواری، شایستگی‌های قابل مشاهده)", [
    "موردکاوی فردی و بحث گروهی ← ۴ شایستگی عمومی (هر شایستگی عمومی در دو تمرین دیده می‌شود)",
    "مصاحبه‌ی تخصصی ← ۴ تخصصی + ارزش‌های سازمانی + تناسب بافتار",
    "آزمون‌های روانشناختی ← ۵ شایستگی روانشناختی (با دروازه‌ی سلامت روان)",
  ]);
}
