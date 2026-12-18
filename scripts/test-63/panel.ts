import { readFile } from "node:fs/promises";
import bcrypt from "bcryptjs";
import { DEMO_PASSWORD } from "../seed-data/demo-users";
import type { CurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { saveUpload } from "@/lib/uploads";
import { saveDetailedReport } from "@/modules/assessment-ratings/detailed-report";
import { linkAccount } from "@/modules/person-accounts/service";
import { newMessageSchema, postSchema } from "@/modules/center-messages/schema";
import { sendMessage, replyAsCentre } from "@/modules/center-messages/service";
import { saveMyFeedback } from "@/modules/system-feedback/service";
import { feedbackSchema } from "@/modules/system-feedback/schema";
import { contentSchema } from "@/modules/shared-content/schema";
import { contentService, changeStatus } from "@/modules/shared-content/service";
import { label, TAG, people, type Ids } from "./data";
import { date } from "./assessment";

export async function uploadSamples(ids: Ids, user: CurrentUser, files: string[]) {
  for (const [key, name] of [
    ["resume", "رزومه نسترن رادمنش"],
    ["report", "کارنامه تطبیقی نسترن رادمنش"],
    ["guide", "راهنمای بازخورد"],
    ["contract", "ریز هزینه ارزیابی"],
  ] as const) {
    const pdf = await readFile(`scripts/test-63/assets/${key}.pdf`);
    const upload = await saveUpload(user, new File([new Uint8Array(pdf)], `${TAG} - ${name}.pdf`), [
      "application/pdf",
    ]);
    const row = await db.uploadArtifact.findUniqueOrThrow({ where: { id: upload.id } });
    files.push(row.fileId);
    ids[key === "contract" ? "contractPdf" : key] = row.id;
  }
}

export async function panel(ids: Ids, user: CurrentUser) {
  const candidateId = ids["H2:nastaran"];
  await saveDetailedReport(candidateId, { fileId: ids.report }, user);
  await db.assessmentCandidate.update({
    where: { id: candidateId },
    data: { detailedReportAt: date("1405/08/08") },
  });
  await db.personEvent.updateMany({
    where: { refId: candidateId, kind: "detailed_report_attached" },
    data: { occurredAt: date("1405/08/08") },
  });
  // New, unprivileged demo accounts only. Never repurpose a viewer or reset an existing password.
  const role = await db.role.findFirstOrThrow({ where: { slug: "viewer", isActive: true, isSuper: false } });
  async function createViewer(k: "nastaran" | "saman"): Promise<CurrentUser> {
    const { firstName, lastName, mobile, nationalId } = await db.personProfile.findUniqueOrThrow({
      where: { id: ids[k] },
    });
    if (!mobile) throw Error("Missing demo mobile");
    const account = await db.user.create({
      data: {
        legacyId: `${TAG}:viewer:${k}`,
        firstName,
        lastName,
        mobile,
        nationalId,
        roleSlug: role.slug,
        passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10),
      },
    });
    ids["viewer:" + k] = account.id;
    await linkAccount(ids[k], mobile, user);
    return {
      id: account.id,
      mobile,
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      role: { slug: role.slug, name: role.name, isSuper: false },
      permissions: new Set<string>(),
      panels: [],
    };
  }
  const viewer = await createViewer("nastaran");
  const learner = await createViewer("saman");
  const book = await contentService.create(
    user,
    contentSchema.parse({
      title: label("گفت‌وگوی بازخورد در ۳۰ دقیقه"),
      kind: "guide",
      category: "مهارت‌های سرپرستی",
      tags: [TAG, "بازخورد", "مدیریت عملکرد"],
      summary: "کاربرگ نشست مدیران برای انتخاب شاهد رفتاری، گفت‌وگو، تعیین شاخص و پیگیری یک توافق قابل سنجش.",
      author: "هسته تخصصی توسعه منابع انسانی",
      publisher: label("مدرسه مدیران آینده"),
      publishedOn: "1405/09/20",
      issueNo: `${TAG}/01`,
      fileId: ids.guide,
      audienceAll: false,
      personIds: people.map((k) => ids[k]),
      unitIds: [],
      familyIds: [],
      coreIds: [],
    }),
  );
  await changeStatus(book.id, "publish");
  ids.book = book.id;
  const thread = await sendMessage(
    viewer,
    ids.nastaran,
    newMessageSchema.parse({
      subject: label("نمونه گزارش سه‌ماهه پس از انتصاب"),
      body: "برای جلسه پیگیری، زمان جذب و درصد توافق‌های اجراشده را با کدام بازه مقایسه کنم؟",
    }),
  );
  await replyAsCentre(
    user,
    thread,
    postSchema.parse({
      body: "گزارش آبان را مبنا قرار دهید. تعداد پرونده‌ها، میانگین زمان جذب و سهم توافق‌های اجراشده را به تفکیک ماه ثبت کنید. فرم بازخورد در بخش انتشارات قرار دارد.",
    }),
  );
  ids.thread = thread;
  await sendMessage(
    learner,
    ids.saman,
    newMessageSchema.parse({
      subject: label("پروژه پایانی جبران خدمات"),
      body: "آیا می‌توانم برای تمرین دوم دی جدول هزینه اضافه‌کاری سه واحد را بدون نام کارکنان ارائه کنم؟",
    }),
  );
  await saveMyFeedback(
    learner,
    feedbackSchema.parse({
      rating: 5,
      comment: label("بعد از کارگاه مذاکره توانستم زمان بازبینی توافق را با سرپرست شیفت مشخص کنم."),
      answers: {
        information: "5",
        registration: "5",
        scheduling: "4",
        assessment: "4",
        results: "5",
        development: "5",
        training: "5",
        content: "4",
      },
    }),
  );
  await saveMyFeedback(
    viewer,
    feedbackSchema.parse({
      rating: 4,
      comment: label("مقایسه دو ارزیابی و تمرین مذاکره مفید بود. تقویم جلسات زودتر اعلام شود."),
      answers: {
        information: "4",
        registration: "5",
        scheduling: "3",
        assessment: "5",
        results: "5",
        development: "4",
        training: "5",
        content: "4",
        monitoring: "4",
        certificate: "5",
        support: "4",
      },
    }),
  );
}
