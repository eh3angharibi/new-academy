import assert from "node:assert/strict";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth/session";
import { assignmentService } from "@/modules/assignments/service";
import { assignmentSchema } from "@/modules/assignments/schema";
import { decisionService } from "@/modules/governance-decisions/service";
import { decisionSchema } from "@/modules/governance-decisions/schema";
import { certificateService } from "@/modules/certificates/service";
import { certificateSchema, issueSchema } from "@/modules/certificates/schema";
import { issueCertificate } from "@/modules/certificates/workflow";
import { coreService } from "@/modules/cores/service";
import { programService, saveAttendance } from "@/modules/cores/programs";
import { proposalService } from "@/modules/cores/proposals";
import * as C from "@/modules/cores/schema";
import { matchNeed } from "@/modules/succession/matching";
import { addCandidate, updateCandidate, needService } from "@/modules/succession/service";
import { needSchema, candidateSchema } from "@/modules/succession/schema";
import { contractSchema, costSchema } from "@/modules/assessment-finance/schema";
import { contractService } from "@/modules/assessment-finance/contracts";
import { costService } from "@/modules/assessment-finance/costs";
import { centers, label, families, staff, TAG, type Ids } from "./data";

export async function finance(ids: Ids, user: CurrentUser) {
  const closed = centers.slice(0, 3);
  const contract = await contractService.create(
    user,
    contractSchema.parse({
      number: `${TAG}/K-01`,
      title: label("خدمات ارزیابی و سنجش مجدد مدیران"),
      provider: label("مؤسسه سنجش آبان"),
      startDate: "1405/03/01",
      endDate: "1405/09/30",
      currency: "IRR",
      totalAmount: 1_020_000_000,
      status: "active",
      description:
        "شامل اجرای سه کانون، ثبت شواهد، جلسه یکپارچه‌سازی و گزارش بازخورد. هر نوبت حضور سقف شصت میلیون ریال دارد.",
      centers: closed.map((c) => ({
        centerId: ids[c.code],
        amount: Object.keys(c.scores).length * 60e6,
        basis: "سقف شصت میلیون ریال به ازای هر نفر در هر نوبت ارزیابی",
      })),
      files: [{ uploadId: ids.contractPdf }],
    }),
  );
  ids.contract = contract.id;
  for (const c of closed) {
    const keys = Object.keys(c.scores);
    const shares = keys.map((k) => ({ candidateId: ids[`${c.code}:${k}`], amount: null }));
    const common = { centerId: ids[c.code], contractId: contract.id, currency: "IRR", incurredOn: c.end };
    for (const [category, title, perHead] of [
      ["assessor_fee", "داوری و جلسه یکپارچه‌سازی", 38],
      ["venue", "سالن و تجهیزات ضبط", 10],
      ["catering", "پذیرایی دو روز کانون", 6],
    ] as const) {
      await costService.create(
        user,
        costSchema.parse({
          ...common,
          category,
          title: label(title),
          kind: "shared",
          method: "equal",
          shares,
          amount: perHead * 1e6 * keys.length,
          note: `${TAG}/${c.code} | هزینه مشترک به نسبت تعداد حاضران قطعی`,
        }),
      );
    }
    await costService.create(
      user,
      costSchema.parse({
        ...common,
        category: "assessment_test",
        kind: "direct",
        candidateId: shares[0].candidateId,
        title: label("جلسه بازخورد انفرادی تکمیلی"),
        amount: 12e6,
        note: `${TAG}/${c.code} | مصاحبه ۴۵ دقیقه‌ای و تحویل جمع‌بندی مکتوب`,
      }),
    );
  }
}

export async function organizing(ids: Ids, user: CurrentUser) {
  async function decide(
    key: string,
    decidedAt: string,
    subject: string,
    description: string,
    familyId?: string,
  ) {
    const row = await decisionService.create(
      user,
      decisionSchema.parse({
        body: familyId ? "committee" : "council",
        familyId,
        number: `${TAG}/${key}`,
        decidedAt,
        subject: label(subject),
        description,
      }),
    );
    return row.id;
  }
  for (const f of ["hr", "fin"] as const) {
    const hr = f === "hr",
      familyId = ids[f];
    const holders = hr ? (["nastaran", "shirin", "pouya"] as const) : (["mina", "arash", "radin"] as const);
    const decisionId = await decide(
      `CERT-${f}`,
      "1405/08/12",
      `صدور گواهینامه مدیریت میانی ${families[f]}`,
      `کمیته نتیجه قطعی ارزیابی، رعایت محرمانگی و هم‌سطحی شغل را برای ${holders.map((k) => staff[k].slice(0, 2).join(" ")).join("، ")} بررسی و تأیید کرد.`,
      familyId,
    );
    for (const k of holders) {
      const c = hr ? (k === "shirin" ? "H1" : "H2") : "F1";
      const cert = await certificateService.create(
        user,
        certificateSchema.parse({
          personId: ids[k],
          familyId,
          level: 2,
          candidateId: ids[`${c}:${k}`],
          centerHeadName: label("رئیس مرکز"),
          committeeChairName: label(`رئیس کمیته ${families[f]}`),
          centerHeadSignedAt: "1405/08/13",
          committeeChairSignedAt: "1405/08/14",
          note: label("نسخه نمایشی بدون اعتبار اداری"),
        }),
      );
      await issueCertificate(user, cert.id, issueSchema.parse({ decisionId, issuedAt: "1405/08/15" }));
      ids[`cert:${k}`] = cert.id;
    }
    const core = await db.expertCore.findFirstOrThrow({
      where: { familyId, level: null },
      include: { memberships: true },
    });
    assert.deepEqual(new Set(core.memberships.map((m) => m.personId)), new Set(holders.map((k) => ids[k])));
    ids[`core:${f}`] = core.id;
    const topic = hr ? "یکسان‌سازی فرم بازخورد مدیران" : "استاندارد گزارش جریان نقد ۱۳ هفته‌ای";
    await coreService.update(
      user,
      core.id,
      C.coreSchema.parse({
        familyId,
        title: label(core.title),
        secretary: staff[holders[0]].slice(0, 2).join(" "),
        description: `انتقال تجربه مدیران و پایش اجرای طرح ${topic}`,
      }),
    );
    const outcome = hr
      ? "نسخه آزمایشی فرم شامل شاهد رفتاری، شاخص نتیجه و مهلت پیگیری در دو واحد اجرا شود."
      : "پنج سرفصل مشترک ورود و خروج وجه تعریف شد. هر دوشنبه خزانه‌داری برآورد را با وصول واقعی تطبیق دهد.";
    const program = await programService.create(
      user,
      C.programSchema.parse({
        coreId: core.id,
        kind: "experience",
        title: label(topic),
        heldOn: "1405/08/21",
        hours: 3,
        venue: "سالن جلسات مرکز",
        status: "held",
        description: "مقایسه دو تجربه واحدهای تابعه و توافق بر معیار پذیرش طرح",
        outcomes: outcome,
        inviteMembers: true,
      }),
    );
    await saveAttendance(
      program.id,
      C.attendanceSchema.parse({ cells: holders.map((k) => ({ personId: ids[k], status: "present" })) }),
    );
    await programService.create(
      user,
      C.programSchema.parse({
        coreId: core.id,
        kind: "workshop",
        title: label(`بازبینی نتایج اجرای آزمایشی | ${topic}`),
        heldOn: hr ? "1405/10/09" : "1405/10/16",
        hours: 4,
        venue: "اتاق کارگروه‌های تخصصی",
        status: "planned",
        description: "اعضا یک نمونه تکمیل‌شده و فهرست موانع اجرا را به نشست بیاورند.",
        inviteMembers: true,
      }),
    );
    const approval = await decide(`CORE-${f}`, "1405/08/24", topic, outcome, familyId);
    const base = { coreId: core.id, programId: program.id, raisedOn: "1405/08/21" };
    await proposalService.create(
      user,
      C.proposalSchema.parse({
        ...base,
        kind: "proposal",
        status: "approved",
        decisionId: approval,
        title: label(topic),
        description: outcome,
        authorIds: [ids[holders[0]], ids[holders[1]]],
      }),
    );
    await proposalService.create(
      user,
      C.proposalSchema.parse({
        ...base,
        kind: "challenge",
        status: "referred",
        title: label(hr ? "ناهمسانی مقیاس‌های ارزیابی واحدها" : "تأخیر دریافت مانده بانک شعب"),
        description: hr
          ? "کارگروه تبدیل مقیاس‌های پنج و ده‌درجه‌ای را با سه نمونه کنترل کند."
          : "کمیته درباره مهلت ارسال تا ساعت ده و تعیین جانشین خزانه‌دار تصمیم بگیرد.",
        authorIds: [ids[holders[2]]],
      }),
    );
    const values = {
      workPostId: ids[`post:${f}2`],
      reason: hr ? "new_post" : "planned",
      neededBy: hr ? "1405/09/01" : "1405/11/01",
      requestingUnitId: ids.company,
      status: "open",
      note: label(
        hr
          ? "راه‌اندازی مدیریت سرمایه انسانی و پایش سه‌ماهه پس از انتصاب"
          : "تهیه فهرست جانشینی مدیریت مالی پیش از دوره بودجه",
      ),
    };
    const need = await needService.create(user, needSchema.parse(values));
    ids[`need:${f}`] = need.id;
    const matches = (await matchNeed(need.id)).filter((m) => holders.some((k) => ids[k] === m.person.id));
    assert.equal(matches.length, 3);
    for (const [i, m] of matches.entries()) {
      if (!hr && i === 2) continue; // Retain a live match for the presentation.
      const candidate = await addCandidate(need.id, m.person.id);
      const selected = hr && m.person.id === ids.nastaran;
      if (selected) {
        const assignment = await assignmentService.create(
          user,
          assignmentSchema.parse({
            personId: m.person.id,
            workPostId: values.workPostId,
            entryPathId: ids["entry:hr"],
            centerApproved: true,
            effectiveFrom: "1405/09/01",
            notes: label("مصوبه شورا برای انتصاب مدیر سرمایه انسانی و ارائه گزارش پس از ۹۰ روز"),
          }),
        );
        ids.placement = assignment.id;
      }
      await updateCandidate(
        candidate,
        candidateSchema.parse({
          status: hr ? (selected ? "selected" : "rejected") : i === 0 ? "reviewing" : "introduced",
          introducedAt: "1405/08/25",
          decidedAt: hr ? "1405/08/28" : null,
          assignmentId: selected ? ids.placement : null,
          note: label(
            hr
              ? selected
                ? "بهبود ۲۱ امتیازی، قبولی هر دو کارگاه و تجربه هدایت تیم مبنای انتخاب بود."
                : "برای فرصت بعدی در بانک مدیران باقی بماند."
              : "در انتظار بررسی نمونه برنامه کنترل نقدینگی در شورا",
          ),
        }),
      );
    }
    const council = hr
      ? await decide(
          "BOARD-01",
          "1405/08/28",
          "انتصاب نسترن رادمنش به مدیریت سرمایه انسانی",
          "شورا پس از بررسی سه نامزد و نتایج سنجش مجدد، انتصاب از اول آذر و ارزیابی عملکرد پس از ۹۰ روز را تصویب کرد.",
        )
      : null;
    await needService.update(
      user,
      need.id,
      needSchema.parse({ ...values, status: hr ? "decided" : "reviewing", decisionId: council }),
    );
  }
}
