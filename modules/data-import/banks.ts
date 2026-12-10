import "server-only";
import { db } from "@/lib/db";
import { badRequest } from "@/lib/errors";
import { normalizeMobile, searchKey } from "@/lib/normalize";
import type { XlsxBook } from "@/lib/xlsx-read";
import { TOOL_DIFFICULTIES, TOOL_FORMATS, TOOL_METHODS } from "@/modules/assessment-centers/kinds";
import { assessmentToolSchema } from "@/modules/assessment-tools/schema";
import { assessmentToolService } from "@/modules/assessment-tools/service";
import { assessorSchema } from "@/modules/assessors/schema";
import { assessorService } from "@/modules/assessors/service";
import { COMPETENCY_CATEGORIES } from "@/modules/competencies/categories";
import { MANAGEMENT_LEVELS } from "@/modules/job-titles/levels";
import { DEFAULT_CRITERIA, DELIVERY_MODES, LEARNING_TYPES } from "@/modules/learning-courses/kinds";
import { learningCourseSchema } from "@/modules/learning-courses/schema";
import { learningCourseService } from "@/modules/learning-courses/service";
import { created, digits, levelsOf, num, pick, read, sheetRows, skipped, yesNo, type ImportRun } from "./core";
import { competencies, families, peopleByNationalId } from "./refs";

/** Template 04: «ارزیابان»، «ابزارها» (+ «شایستگی‌های ابزار»). */
export const ASSESSMENT_SHEETS = ["ارزیابان", "ابزارها", "شایستگی‌های ابزار"];
/** Template 05: «دوره‌ها» (+ «شایستگی‌های دوره»، «گروه‌های شغلی دوره»). */
export const LEARNING_SHEETS = ["دوره‌ها", "شایستگی‌های دوره", "گروه‌های شغلی دوره"];

/** Rows of a child sheet grouped by their parent's name (searchKey). */
async function grouped<T>(run: ImportRun, rows: ReturnType<typeof sheetRows>, parent: string, map: (r: (typeof rows)[number]) => T) {
  const out = new Map<string, T[]>();
  await run.each(rows, async (r) => {
    const k = searchKey(r.get(parent));
    if (!k) throw badRequest(`«${parent}» الزامی است`);
    out.set(k, [...(out.get(k) ?? []), map(r)]);
    return read();
  });
  return out;
}

export async function importAssessmentBanks(book: XlsxBook, run: ImportRun) {
  const people = await peopleByNationalId();
  const existing = await db.assessor.findMany({ select: { firstName: true, lastName: true, mobile: true } });
  const mobiles = new Set(existing.map((a) => a.mobile).filter(Boolean));
  const names = new Set(existing.map((a) => searchKey(`${a.firstName} ${a.lastName}`)));
  await run.each(sheetRows(book, "ارزیابان"), async (r) => {
    const name = `${r.get("نام")} ${r.get("نام خانوادگی")}`.trim();
    const mobile = normalizeMobile(r.get("شماره موبایل"));
    if (mobile ? mobiles.has(mobile) : names.has(searchKey(name))) return skipped(`ارزیاب «${name}» از قبل هست`);
    const nationalId = digits(r.get("کد ملی"), 10);
    const values = assessorSchema.parse({
      firstName: r.get("نام"),
      lastName: r.get("نام خانوادگی"),
      mobile: r.opt("شماره موبایل"),
      isExternal: yesNo(r.get("ارزیاب بیرونی"), "ارزیاب بیرونی"),
      organization: r.opt("سازمان"),
      expertise: COMPETENCY_CATEGORIES.filter((c) => yesNo(r.get(`تخصص: ${c.label}`), `تخصص: ${c.label}`)).map((c) => c.value),
      psychApprovedAt: r.get("تاریخ تأیید کارگروه روانشناسی"),
      personId: nationalId ? people.get(nationalId).id : null,
      notes: r.opt("یادداشت"),
    });
    if (run.mode === "write") {
      const id = (await assessorService.create(run.user, values)).id;
      await run.audit("assessors", id, `ارزیاب «${name}» (ورود از اکسل)`, r);
    }
    if (mobile) mobiles.add(mobile);
    names.add(searchKey(name));
    return created(name);
  }, { firstName: "نام", lastName: "نام خانوادگی", mobile: "شماره موبایل", psychApprovedAt: "تاریخ تأیید کارگروه روانشناسی" });

  const comps = await competencies();
  const toolComps = await grouped(run, sheetRows(book, "شایستگی‌های ابزار"), "نام ابزار", (r) => comps.get(r.get("نام شایستگی")).id);
  const tools = new Set((await db.assessmentTool.findMany({ select: { name: true } })).map((t) => searchKey(t.name)));
  await run.each(sheetRows(book, "ابزارها"), async (r) => {
    const name = r.get("نام ابزار");
    const k = searchKey(name);
    if (name && tools.has(k)) return skipped(`ابزار «${name}» از قبل هست (شایستگی‌هایش را در سامانه ویرایش کنید)`);
    const values = assessmentToolSchema.parse({
      name,
      method: pick(TOOL_METHODS, r.get("روش"), "روش"),
      format: pick(TOOL_FORMATS, r.get("قالب اجرا"), "قالب اجرا"),
      difficulty: pick(TOOL_DIFFICULTIES, r.get("دشواری"), "دشواری"),
      durationMinutes: num(r.get("مدت (دقیقه)")),
      description: r.opt("شرح"),
      competencyIds: [...new Set(toolComps.get(k) ?? [])],
    });
    if (run.mode === "write") {
      const id = (await assessmentToolService.create(run.user, values)).id;
      await run.audit("assessment_tools", id, `ابزار «${name}» (ورود از اکسل)`, r);
    }
    tools.add(k);
    return created(`${name} — ${values.competencyIds.length} شایستگی`);
  }, { name: "نام ابزار", method: "روش", durationMinutes: "مدت (دقیقه)" });
  for (const k of toolComps.keys()) {
    if (!tools.has(k)) run.fail("شایستگی‌های ابزار", null, "ابزاری در این برگه آمده که نه در سامانه هست نه در برگه‌ی «ابزارها»");
  }
}

export async function importCourses(book: XlsxBook, run: ImportRun) {
  const comps = await competencies();
  const fams = await families();
  const courseComps = await grouped(run, sheetRows(book, "شایستگی‌های دوره"), "عنوان دوره", (r) => ({
    competencyId: comps.get(r.get("نام شایستگی")).id,
    targetScore: num(r.get("نمره‌ی هدف")),
    weight: num(r.get("وزن")),
  }));
  const courseFams = await grouped(run, sheetRows(book, "گروه‌های شغلی دوره"), "عنوان دوره", (r) => fams.get(r.get("گروه شغلی")).id);
  const courses = new Set((await db.learningCourse.findMany({ select: { title: true } })).map((c) => searchKey(c.title)));
  await run.each(sheetRows(book, "دوره‌ها"), async (r) => {
    const title = r.get("عنوان دوره");
    const k = searchKey(title);
    if (title && courses.has(k)) return skipped(`دوره‌ی «${title}» از قبل هست`);
    const values = learningCourseSchema.parse({
      title,
      code: r.opt("کد"),
      learningType: pick(LEARNING_TYPES, r.get("نوع یادگیری"), "نوع یادگیری"),
      delivery: pick(DELIVERY_MODES, r.get("شیوه‌ی اجرا"), "شیوه‌ی اجرا"),
      durationHours: num(r.get("مدت (ساعت)")),
      provider: r.opt("ارائه‌دهنده"),
      instructor: r.opt("مدرس"),
      passThreshold: num(r.get("حد قبولی")),
      minGap: num(r.get("حداقل گپ برای پیشنهاد")),
      levels: levelsOf(r, MANAGEMENT_LEVELS),
      spotPlayerCourseId: r.opt("شناسه‌ی دوره در اسپات‌پلیر"),
      description: r.opt("شرح"),
      syllabus: r.opt("سرفصل‌ها"),
      familyIds: [...new Set(courseFams.get(k) ?? [])],
      competencies: courseComps.get(k) ?? [],
      criteria: DEFAULT_CRITERIA,
    });
    if (run.mode === "write") {
      const id = (await learningCourseService.create(run.user, values)).id;
      await run.audit("learning_courses", id, `دوره‌ی «${title}» (ورود از اکسل)`, r);
    }
    courses.add(k);
    return created(`${title} — ${values.competencies.length} شایستگی`);
  }, {
    title: "عنوان دوره", learningType: "نوع یادگیری", delivery: "شیوه‌ی اجرا", durationHours: "مدت (ساعت)",
    passThreshold: "حد قبولی", minGap: "حداقل گپ", competencies: "شایستگی‌های دوره",
  });
  for (const [sheet, keys] of [
    ["شایستگی‌های دوره", courseComps.keys()],
    ["گروه‌های شغلی دوره", courseFams.keys()],
  ] as const) {
    for (const k of keys) {
      if (!courses.has(k)) run.fail(sheet, null, "دوره‌ای در برگه‌های فرعی آمده که در برگه‌ی «دوره‌ها» نیست");
    }
  }
}
