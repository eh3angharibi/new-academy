import assert from "node:assert/strict";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth/session";
import { entryPathService } from "@/modules/entry-paths/service";
import { entryPathSchema } from "@/modules/entry-paths/schema";
import { jobTitleService } from "@/modules/job-titles/service";
import { jobTitleSchema } from "@/modules/job-titles/schema";
import { orgUnitSchema } from "@/modules/org-units/schema";
import { orgUnitService } from "@/modules/org-units/service";
import { workPostSchema } from "@/modules/work-posts/schema";
import { workPostService } from "@/modules/work-posts/service";
import { personSchema } from "@/modules/people/schema";
import { personService } from "@/modules/people/service";
import { assignmentSchema } from "@/modules/assignments/schema";
import { assignmentService } from "@/modules/assignments/service";
import { behaviorTagSchema } from "@/modules/behavior-tags/schema";
import { behaviorTagService, recordTags } from "@/modules/behavior-tags/service";
import { nationalId } from "../scenario/common";
import { families, label, people, staff, TAG, type Ids } from "./data";

const jobs = {
  hr: [
    [
      "مدیر سرمایه انسانی",
      "تصویب ساختار پرداخت، راهبری توسعه مدیران و پایش نرخ ماندگاری",
      "تجربه مذاکره جمعی و راهبری تیم چندتخصصی",
    ],
    [
      "رئیس توسعه کارکنان",
      "هماهنگی تیم جذب و ارزیابی، کنترل شاخص‌های استخدام و ارائه گزارش به مدیر",
      "مدیریت منابع انسانی و سابقه سرپرستی پروژه",
    ],
    [
      "کارشناس توسعه کارکنان",
      "تهیه گزارش عملکرد، مصاحبه و نیازسنجی آموزشی",
      "تحلیل داده پرسنلی و مهارت مصاحبه ساختاریافته",
    ],
  ],
  fin: [
    [
      "مدیر برنامه‌ریزی مالی",
      "مدیریت نقدینگی، تصویب بودجه و ارزیابی ریسک سبد پروژه",
      "سابقه سرپرستی مالی و ارائه گزارش به هیئت مدیره",
    ],
    [
      "رئیس تحلیل مالی",
      "کنترل انحراف بودجه و اعتبارسنجی گزارش جریان نقدی",
      "تحصیلات مالی و سابقه تدوین بودجه عملیاتی",
    ],
    [
      "کارشناس تحلیل مالی",
      "تطبیق اقلام، تحلیل صورت‌های مالی و تهیه مدل تنزیل",
      "تسلط بر مدل‌سازی و مبانی حسابداری",
    ],
  ],
};

export async function organization(ids: Ids, user: CurrentUser) {
  const company = await db.orgUnit.findFirstOrThrow({
    where: { kind: "company", name: "مرکز رشد و توسعه مدیریت", isActive: true },
  });
  ids.company = company.id;
  const tag = await behaviorTagService.create(
    user,
    behaviorTagSchema.parse({ name: TAG, color: "#075985", category: "ارائه مدیریتی | داده ساختگی" }),
  );
  ids.tag = tag.id;
  for (const f of ["hr", "fin"] as const) {
    const familyId = (ids[f] = (
      await db.jobFamily.findFirstOrThrow({ where: { name: families[f], isActive: true } })
    ).id);
    assert.equal(
      await db.expertCore.count({ where: { familyId, level: null } }),
      0,
      "An existing core must remain independent",
    );
    const unit = await orgUnitService.create(
      user,
      orgUnitSchema.parse({
        name: label(f === "hr" ? "معاونت سرمایه انسانی" : "معاونت مالی و سرمایه‌گذاری"),
        kind: "division",
        code: `${TAG}-${f.toUpperCase()}`,
        parentId: company.id,
      }),
    );
    ids[`unit:${f}`] = unit.id;
    for (const [i, [name, description, requirements]] of jobs[f].entries()) {
      const level = i + 2,
        key = `${f}${level}`;
      const title = await jobTitleService.create(
        user,
        jobTitleSchema.parse({
          name: label(name),
          familyId,
          level,
          description,
          requirements,
          minExperienceYears: [10, 6, 2][i],
        }),
      );
      ids[`title:${key}`] = title.id;
      const post = await workPostService.create(
        user,
        workPostSchema.parse({
          jobTitleId: title.id,
          orgUnitId: unit.id,
          capacity: [1, 3, 8][i],
          isTarget: i === 0,
          code: `${TAG}-P-${key.toUpperCase()}`,
          notes: label(description),
        }),
      );
      ids[`post:${key}`] = post.id;
    }
    ids[`entry:${f}`] = (
      await entryPathService.create(
        user,
        entryPathSchema.parse({
          name: label(`انتخاب مدیران ${families[f]}`),
          kind: "appointment",
          code: `${TAG}-AC-${f}`,
          familyIds: [familyId],
          levels: [2],
          startDate: "1405/02/01",
          endDate: "1405/12/29",
          description: "بررسی آمادگی مدیران میانی با امکان سنجش دوباره پس از آموزش",
        }),
      )
    ).id;
  }
  ids.development = (
    await entryPathService.create(
      user,
      entryPathSchema.parse({
        name: label("مدرسه مدیران آینده"),
        kind: "development",
        code: `${TAG}-DEV`,
        familyIds: [ids.hr, ids.fin],
        levels: [2, 3, 4],
        startDate: "1405/01/20",
        endDate: "1405/12/29",
        description: "برنامه توسعه مبتنی بر نتایج کانون و تمرین در محیط کار",
      }),
    )
  ).id;
  const items = await db.personVocabularyItem.findMany({
    where: { isActive: true },
    select: { id: true, kind: true, name: true, parentId: true },
  });
  function vocab(kind: string, name: string) {
    const v = items.find((r) => r.kind === kind && r.name === name);
    assert(v, `Missing ${kind} ${name}`);
    return v;
  }
  // Create the two presentation leads last so they are on the first page of the people list.
  for (const k of [...people].reverse()) {
    const i = people.indexOf(k);
    const [firstName, lastName, gender, age, city, field, university, f, level, history] = staff[k];
    const county = vocab("county", city);
    assert(county.parentId);
    const mobile = `09120063${String(100 + i)}`;
    const id = nationalId(String(963510000 + i));
    assert.equal(await db.user.count({ where: { OR: [{ mobile }, { nationalId: id }] } }), 0);
    assert.equal(await db.personProfile.count({ where: { mobile } }), 0);
    const start = 1405 - age + 24 + (i % 3);
    const r = await personService.create(
      user,
      personSchema.parse({
        firstName,
        lastName: label(lastName),
        age,
        mobile,
        nationalId: id,
        genderId: vocab("gender", gender).id,
        maritalStatusId: vocab("marital_status", i % 3 === 1 ? "مجرد" : "متأهل").id,
        educationLevelId: vocab("education_level", level === 3 || i % 2 === 1 ? "کارشناسی ارشد" : "کارشناسی")
          .id,
        fieldOfStudyId: vocab("field_of_study", field).id,
        universityId: vocab("university", `دانشگاه ${university}`).id,
        universityTypeId: vocab("university_type", "دولتی").id,
        countyId: county.id,
        provinceId: county.parentId,
        contractTypeId: vocab(
          "contract_type",
          level === 3 ? "استخدام رسمی" : i % 2 ? "استخدام پیمانی" : "قرارداد کار دائم (غیرموقت)",
        ).id,
        recruitmentMethodId: vocab("recruitment_method", i % 2 ? "آزمون استخدامی" : "فراخوان یا آگهی استخدام")
          .id,
        tenureNote: `${TAG} | پرونده و اطلاعات تماس ساختگی\nآغاز همکاری در ${start.toLocaleString("fa-IR", { useGrouping: false })}؛ ${history}`,
        resumeId: k === "nastaran" ? ids.resume : null,
      }),
    );
    ids[k] = r.id;
    await db.personProfile.update({ where: { id: r.id }, data: { legacyId: `${TAG}:person:${k}` } });
    await recordTags(r.id, "hr", [tag.id], user);
    for (const l of level === 3 ? [4, 3] : [4]) {
      const seat = await assignmentService.create(
        user,
        assignmentSchema.parse({
          personId: r.id,
          workPostId: ids[`post:${f}${l}`],
          isPrimary: true,
          effectiveFrom: `${l === 4 ? start : start + 6}/01/15`,
          notes: label(
            l === 4
              ? "شروع همکاری در تیم کارشناسی"
              : `ارتقا به سرپرستی پس از شش سال تجربه در واحد ${families[f]}`,
          ),
        }),
      );
      await db.personJobAssignment.update({
        where: { id: seat.id },
        data: { legacyId: `${TAG}:seat:${k}:${l}` },
      });
    }
  }
}
