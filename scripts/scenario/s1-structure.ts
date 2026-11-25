/**
 * Stage 1 — «ساختار و افراد»: org units → job titles → work posts → people → seats.
 */
import { adminUser, app, nationalId, say, stage, T, TAG, type Ctx } from "./common";

export async function stage1(ctx: Ctx) {
  stage("مرحله‌ی ۱ — ساختار سازمانی، شغل، پست، افراد و اتصال فرد به پست");
  const db = await app();
  const user = await adminUser();
  const { orgUnitSchema } = await import("../../modules/org-units/schema");
  const { orgUnitService } = await import("../../modules/org-units/service");
  const { jobTitleSchema } = await import("../../modules/job-titles/schema");
  const { jobTitleService } = await import("../../modules/job-titles/service");
  const { workPostSchema } = await import("../../modules/work-posts/schema");
  const { workPostService } = await import("../../modules/work-posts/service");
  const { personSchema } = await import("../../modules/people/schema");
  const { personService } = await import("../../modules/people/service");
  const { assignmentSchema } = await import("../../modules/assignments/schema");
  const { assignmentService } = await import("../../modules/assignments/service");

  // ── Org units: the centre exists (imported); the scenario adds a division and a department.
  const center = await db.orgUnit.findFirstOrThrow({ where: { name: "مرکز رشد و توسعه مدیریت" } });
  const holding = await db.orgUnit.findFirstOrThrow({ where: { name: "پایا ترابر سینا", kind: "holding" } });
  const company = await db.orgUnit.findFirstOrThrow({
    where: { parentId: holding.id, kind: "company", isActive: true },
    orderBy: { name: "asc" },
  });
  const unit = async (key: string, parentId: string, kind: string, name: string) => {
    const r = await orgUnitService.create(user, orgUnitSchema.parse({ parentId, kind, name, shortName: name.split(" ")[0] }));
    await db.orgUnit.update({ where: { id: r.id }, data: { legacyId: `${T}unit-${key}` } });
    return r.id;
  };
  ctx.centerUnit = center.id;
  ctx.mehdiCompany = company.id;
  ctx.mehdiHolding = holding.id;
  ctx.division = await unit("division", center.id, "division", `معاونت توسعه‌ی مدیریت ${TAG}`);
  ctx.department = await unit("department", ctx.division, "department", `اداره‌ی سنجش و ارزیابی ${TAG}`);
  ctx.mehdiDivision = await unit("mehdi-division", company.id, "division", `معاونت منابع انسانی ${TAG}`);
  say("ساختار سازمانی", "ساختار سازمانی ← افزودن واحد (نوع، واحد بالادست، نام)", [
    `زیر «${center.name}»: «معاونت توسعه‌ی مدیریت» (معاونت) ← «اداره‌ی سنجش و ارزیابی» (اداره)`,
    `زیر «${company.name}» از هلدینگ «${holding.name}»: «معاونت منابع انسانی» (معاونت)`,
  ]);

  // ── Job titles (foundation-wide catalogue: family × management level).
  const family = async (name: string) => (await db.jobFamily.findFirstOrThrow({ where: { name } })).id;
  ctx.familyCeo = await family("مدیریت عامل");
  ctx.familyHr = await family("توسعه منابع انسانی");
  const title = async (key: string, name: string, familyId: string, level: number, years: number, req: string) => {
    const r = await jobTitleService.create(user, jobTitleSchema.parse({
      name, familyId, level, minExperienceYears: years, requirements: req,
      description: "عنوان شغل تستی سناریوی کامل",
    }));
    await db.jobTitle.update({ where: { id: r.id }, data: { legacyId: `${T}title-${key}` } });
    return r.id;
  };
  ctx.titleHead = await title("head", `رئیس مرکز رشد و توسعه‌ی مدیریت ${TAG}`, ctx.familyCeo, 1, 12, "کارشناسی ارشد مدیریت یا روانشناسی؛ گواهینامه‌ی سطح ارشد");
  ctx.titleExpert = await title("expert", `کارشناس ارزیابی شایستگی ${TAG}`, ctx.familyHr, 4, 2, "کارشناسی مرتبط");
  ctx.titleHrManager = await title("hr-manager", `مدیر توسعه‌ی منابع انسانی ${TAG}`, ctx.familyHr, 2, 8, "کارشناسی ارشد مدیریت منابع انسانی");
  say("عنوان‌های شغلی", "مشخصات شغل ← عنوان‌های شغلی (گروه شغلی، سطح مدیریتی، شرایط احراز)", [
    "رئیس مرکز رشد — گروه «مدیریت عامل»، سطح ۱ (ارشد)",
    "کارشناس ارزیابی شایستگی — گروه «توسعه منابع انسانی»، سطح ۴ (کارشناسی)",
    "مدیر توسعه‌ی منابع انسانی — گروه «توسعه منابع انسانی»، سطح ۲ (میانی)",
  ]);

  // ── Work posts (seats): a title in a unit; the head post is a «سمت هدف».
  const post = async (key: string, orgUnitId: string, jobTitleId: string, capacity: number, isTarget: boolean, notes: string) => {
    const r = await workPostService.create(user, workPostSchema.parse({
      orgUnitId, jobTitleId, capacity, isTarget, notes, code: `SCN-${key.toUpperCase()}`,
    }));
    await db.workPost.update({ where: { id: r.id }, data: { legacyId: `${T}post-${key}` } });
    return r.id;
  };
  ctx.postHead = await post("head", center.id, ctx.titleHead, 1, true, "سمت هدف: انتصاب با تأیید مرکز و از مسیر جانشین‌پروری");
  ctx.postExpert = await post("expert", ctx.department, ctx.titleExpert, 3, false, "");
  ctx.postHrManager = await post("hr", ctx.mehdiDivision, ctx.titleHrManager, 1, false, "");
  say("پست‌ها (صندلی‌ها)", "مشخصات شغل ← پست‌ها (واحد + عنوان شغل + ظرفیت + سمت هدف)", [
    "رئیس مرکز رشد در «مرکز رشد و توسعه مدیریت» — ظرفیت ۱، سمت هدف ✔",
    "کارشناس ارزیابی شایستگی در «اداره‌ی سنجش و ارزیابی» — ظرفیت ۳",
    `مدیر توسعه‌ی منابع انسانی در «معاونت منابع انسانی» (${company.name}) — ظرفیت ۱`,
  ]);

  // ── People: every profile field, from the person vocabularies.
  const vocab = async (kind: string, name?: string) =>
    (await db.personVocabularyItem.findFirst({ where: { kind, ...(name ? { name } : {}) }, orderBy: { sortOrder: "asc" } }))?.id ?? null;
  const county = async (province: string) => {
    const p = await db.personVocabularyItem.findFirst({ where: { kind: "province", name: province } });
    const c = p && (await db.personVocabularyItem.findFirst({ where: { kind: "county", parentId: p.id } }));
    return { provinceId: p?.id ?? null, countyId: c?.id ?? null };
  };
  const person = async (key: string, v: Record<string, unknown>) => {
    const r = await personService.create(user, personSchema.parse(v));
    await db.personProfile.update({ where: { id: r.id }, data: { legacyId: `${T}person-${key}` } });
    return r.id;
  };
  ctx.ehsan = await person("ehsan", {
    firstName: "احسان", lastName: "غریبی", nationalId: nationalId("001234567"), mobile: "09129990001", age: 34,
    genderId: await vocab("gender", "مرد"), maritalStatusId: await vocab("marital_status", "متأهل"),
    contractTypeId: await vocab("contract_type"), educationLevelId: await vocab("education_level", "کارشناسی ارشد"),
    fieldOfStudyId: await vocab("field_of_study"), universityId: await vocab("university"),
    universityTypeId: await vocab("university_type", "دولتی"), recruitmentMethodId: await vocab("recruitment_method"),
    ...(await county("تهران")),
    tenureNote: "۸ سال سابقه در معاونت توسعه؛ کارشناس ارزیابی شایستگی (داده‌ی تستی)", employmentStatus: "employed",
  });
  ctx.mehdi = await person("mehdi", {
    firstName: "مهدی", lastName: "فرهادی", nationalId: nationalId("002345678"), mobile: "09129990002", age: 41,
    genderId: await vocab("gender", "مرد"), maritalStatusId: await vocab("marital_status", "متأهل"),
    contractTypeId: await vocab("contract_type"), educationLevelId: await vocab("education_level", "دکتری"),
    fieldOfStudyId: await vocab("field_of_study"), universityId: await vocab("university"),
    universityTypeId: await vocab("university_type", "آزاد اسلامی"), recruitmentMethodId: await vocab("recruitment_method"),
    ...(await county("اصفهان")),
    tenureNote: "۱۴ سال سابقه‌ی منابع انسانی در هلدینگ (داده‌ی تستی)", employmentStatus: "employed",
  });
  say("پروفایل افراد", "منابع انسانی ← افراد ← فرد جدید (همه‌ی فیلدها از واژگان فرد)", [
    "احسان غریبی — ۳۴ ساله، کارشناسی ارشد، تهران؛ کد ملی و موبایل تستی معتبر",
    "مهدی فرهادی — ۴۱ ساله، دکتری، اصفهان",
  ]);

  // ── Seats («اتصال فرد و شغل»): history kept; one primary seat at a time.
  const seat = async (key: string, personId: string, workPostId: string, from: string) => {
    const r = await assignmentService.create(user, assignmentSchema.parse({
      personId, workPostId, isPrimary: true, effectiveFrom: from, notes: "سمت فعلی (تستی)",
    }));
    await db.personJobAssignment.update({ where: { id: r.id }, data: { legacyId: `${T}seat-${key}` } });
    return r.id;
  };
  await seat("ehsan", ctx.ehsan, ctx.postExpert, "1398/07/01");
  await seat("mehdi", ctx.mehdi, ctx.postHrManager, "1399/01/15");
  say("اتصال فرد به پست", "منابع انسانی ← اتصال فرد و شغل (فرد، پست، از تاریخ، سمت اصلی)", [
    "احسان غریبی → کارشناس ارزیابی شایستگی، از ۱۳۹۸/۰۷/۰۱ (سمت فعلی در پروفایل و رویداد «انتصاب» در کارنامه)",
    "مهدی فرهادی → مدیر توسعه‌ی منابع انسانی، از ۱۳۹۹/۰۱/۱۵",
  ]);
}
