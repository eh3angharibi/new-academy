/**
 * Stage 5 — «سنجش مجدد و ساماندهی و پایش»: re-assessment → governance decisions → certificates →
 * expert core (automatic membership, program, attendance, proposals) → succession need →
 * system matching and ranking → council decision → the real appointment.
 */
import { adminUser, app, say, stage, TAG, type Ctx } from "./common";
import { runCentre } from "./s3-centre";

export async function stage5(ctx: Ctx) {
  stage("مرحله‌ی ۵ — سنجش مجدد احسان غریبی (شهریور ۱۴۰۵)");
  const IMPROVED: Record<string, number> = {
    "case:negotiation": 8, "case:persuasion": 8, "case:planning": 8, "case:analysis": 10,
    "group:negotiation": 7, "group:persuasion": 7, "group:planning": 7, "group:analysis": 8,
    "interview:solutions": 8, "interview:contracts": 9, "interview:erp-risk": 8, "interview:rollout": 9, "interview:values": 8, "interview:fit": 8,
    "psych:cognitive": 6, "psych:individual": 6, "psych:value-index": 7, "psych:personality": 6,
  };
  await runCentre(ctx, {
    key: "c2", code: "SCN-AC-02", title: `کانون انتصابات مدیریتی — سنجش مجدد ۱۴۰۵ ${TAG}`,
    start: "1405/06/10", end: "1405/06/11", letterDate: "1405/05/25",
    nominees: [{ key: "ehsan", personId: ctx.ehsan!, unitId: ctx.centerUnit!, letter: "۱۴۰۵/ت/۲۰۱", spread: 0,
      rate: (ex, k) => IMPROVED[`${ex}:${k}`] ?? 7,
      notes: { personality: "پس از دوره‌ی خودشناسی، آرام‌تر در فشار گروهی", fit: "تناسب بالا" } }],
  });

  stage("مرحله‌ی ۶ — ساماندهی و پایش");
  const db = await app();
  const user = await adminUser();
  const { decisionSchema } = await import("../../modules/governance-decisions/schema");
  const { decisionService } = await import("../../modules/governance-decisions/service");
  const CS = await import("../../modules/certificates/schema");
  const { certificateService, getCertificateDto } = await import("../../modules/certificates/service");
  const { issueCertificate } = await import("../../modules/certificates/workflow");
  const PS = await import("../../modules/cores/schema");
  const { programService, saveAttendance } = await import("../../modules/cores/programs");
  const { proposalService } = await import("../../modules/cores/proposals");
  const SS = await import("../../modules/succession/schema");
  const { needService, addCandidate, updateCandidate } = await import("../../modules/succession/service");
  const { matchNeed } = await import("../../modules/succession/matching");
  const { assignmentSchema } = await import("../../modules/assignments/schema");
  const { assignmentService } = await import("../../modules/assignments/service");

  const decision = (body: string, number: string, decidedAt: string, subject: string) =>
    decisionService.create(user, decisionSchema.parse({
      body, familyId: body === "committee" ? ctx.familyCeo : null, number, decidedAt, subject, description: `مصوبه‌ی تستی ${TAG}`,
    }));
  const dCert1 = await decision("committee", "SCN-ک-۱۴۰۴/۲۱", "1404/08/05", `تأیید صدور گواهینامه‌ی مهدی فرهادی ${TAG}`);
  const dCert2 = await decision("committee", "SCN-ک-۱۴۰۵/۱۲", "1405/07/05", `تأیید صدور گواهینامه‌ی احسان غریبی ${TAG}`);
  const dProposal = await decision("committee", "SCN-ک-۱۴۰۵/۱۸", "1405/08/20", `تصویب پیشنهاد هسته: چک‌لیست ریسک ERP ${TAG}`);
  const dSuccession = await decision("council", "SCN-ش-۱۴۰۵/۰۹", "1405/08/28", `انتخاب رئیس مرکز رشد از فهرست جانشینی ${TAG}`);
  say("مصوبات ارکان", "ساماندهی و پایش ← مصوبات ارکان ← مصوبه‌ی جدید (مرجع، گروه شغلی، شماره، تاریخ، موضوع)", [
    "کمیته‌ی عالی مدیریت عامل: صدور گواهینامه‌ی مهدی (۱۴۰۴/۰۸/۰۵) و احسان (۱۴۰۵/۰۷/۰۵)، تصویب پیشنهاد هسته (۱۴۰۵/۰۸/۲۰)",
    "شورای سیاست‌گذاری: انتخاب جانشین رئیس مرکز (۱۴۰۵/۰۸/۲۸)",
  ]);

  // Certificates: rest on a finalized result with «تأیید» / «مشروط» for the same family × level.
  const certLines: string[] = [];
  for (const [who, key, cand, d, signed, issued] of [
    ["مهدی فرهادی", "mehdi", ctx["cand:c1:mehdi"], dCert1.id, "1404/08/06", "1404/08/10"],
    ["احسان غریبی", "ehsan", ctx["cand:c2:ehsan"], dCert2.id, "1405/07/06", "1405/07/08"],
  ] as const) {
    const cert = await certificateService.create(user, CS.certificateSchema.parse({
      personId: ctx[key], familyId: ctx.familyCeo, level: 1, candidateId: cand,
      centerHeadName: "رئیس مرکز رشد (تستی)", centerHeadSignedAt: signed,
      committeeChairName: "رئیس کمیته‌ی عالی مدیریت عامل (تستی)", committeeChairSignedAt: signed,
    }));
    const dto = await getCertificateDto(cert.id);
    const failed = dto!.checks.filter((c) => !c.ok);
    if (failed.length) {
      await certificateService.remove(user, cert.id);
      certLines.push(`${who}: صادر نشد — شرط ناموفق: ${failed.map((f) => f.label).join("، ")}`);
      continue;
    }
    const { number } = await issueCertificate(user, cert.id, CS.issueSchema.parse({ decisionId: d, issuedAt: issued }));
    ctx[`cert:${key}`] = cert.id;
    certLines.push(`${who}: ${number} — مدیریت عامل · ارشد، صدور ${issued}، اعتبار ۳ سال؛ ۴ شرط صدور ✔`);
  }
  say("گواهینامه‌ی شایستگی‌های حرفه‌ای", "ساماندهی و پایش ← گواهینامه‌ها ← گواهینامه‌ی جدید (فرد، گروه، سطح، نتیجه‌ی کانون، امضاها) ← «صدور» با مصوبه", [
    ...certLines,
    "شرط‌ها: نتیجه‌ی نهایی‌شده، قبولی دروازه، توصیه‌ی تأیید/مشروط، هم‌گروه و هم‌سطح بودن سمت هدف کانون",
  ]);

  const core = await db.expertCore.findFirst({ where: { familyId: ctx.familyCeo, level: null }, include: { memberships: { where: { status: "active" } } } });
  if (core) {
    const program = await programService.create(user, PS.programSchema.parse({
      coreId: core.id, kind: "experience", title: `نشست انتقال تجربه: ریسک‌های پیاده‌سازی ERP ${TAG}`,
      heldOn: "1405/08/15", hours: 3, venue: "سالن جلسات مرکز", status: "held", inviteMembers: true,
      outcomes: "تجربه‌ی دو پروژه‌ی ERP جمع‌بندی و چک‌لیست ریسک پیشنهاد شد",
    }));
    await saveAttendance(program.id, PS.attendanceSchema.parse({
      cells: core.memberships.map((m) => ({ personId: m.personId, status: "present" })),
    }));
    await programService.create(user, PS.programSchema.parse({
      coreId: core.id, kind: "workshop", title: `کارگاه مذاکره‌ی پیشرفته ${TAG}`, heldOn: "1405/10/10", hours: 4, status: "planned", inviteMembers: true,
    }));
    await proposalService.create(user, PS.proposalSchema.parse({
      coreId: core.id, programId: program.id, kind: "proposal", title: `چک‌لیست ریسک پیاده‌سازی ERP برای شرکت‌ها ${TAG}`,
      raisedOn: "1405/08/15", status: "approved", decisionId: dProposal.id, authorIds: [ctx.ehsan],
    }));
    await proposalService.create(user, PS.proposalSchema.parse({
      coreId: core.id, programId: program.id, kind: "challenge", title: `کمبود مشاور داخلی ERP در هلدینگ‌ها ${TAG}`,
      raisedOn: "1405/08/15", status: "referred", authorIds: [ctx.mehdi],
    }));
    say("هسته‌ی تخصصی مدیران", "ساماندهی و پایش ← هسته‌ها (عضویت خودکار با گواهینامه) ← برنامه / حضور / پیشنهاد", [
      `«${core.title}» با اولین گواهینامه (مهدی، ۱۴۰۴/۰۸/۱۰) خودکار ساخته شد؛ ${core.memberships.length} عضو فعال`,
      "برنامه‌ی برگزارشده: نشست انتقال تجربه (حضور همه) · برنامه‌ی آینده: کارگاه مذاکره (دی ۱۴۰۵)",
      "پیشنهاد احسان: تأییدشده با مصوبه‌ی کمیته‌ی عالی · چالش مهدی: ارجاع به کمیته‌ی عالی",
    ]);
  }

  // Succession on the target post.
  const needInput = {
    workPostId: ctx.postHead, reason: "retirement", neededBy: "1405/10/01", requestingUnitId: ctx.centerUnit,
    status: "open", note: `بازنشستگی رئیس فعلی مرکز رشد ${TAG}`,
  };
  const need = await needService.create(user, SS.needSchema.parse(needInput));
  const matches = await matchNeed(need.id);
  const added = new Map<string, string>();
  for (const m of matches) added.set(m.person.id, await addCandidate(need.id, m.person.id));
  const lines = matches.map((m, i) =>
    `${i + 1}. ${m.person.fullName} — امتیاز ${m.rank.total} (تناسب سمت ${m.rank.fit}، ارزیابی ${m.rank.assessment}، مسیر شغلی ${m.rank.career}، توسعه ${m.rank.development}) · ${m.fitLabel}`);
  const chosen = matches.find((m) => m.person.id === ctx.ehsan) ?? matches[0];
  if (chosen) {
    const seat = await assignmentService.create(user, assignmentSchema.parse({
      personId: chosen.person.id, workPostId: ctx.postHead, entryPathId: (await db.assignmentEntryPath.findFirstOrThrow({ where: { name: "کانون انتصابات مدیریتی" } })).id,
      isPrimary: true, effectiveFrom: "1405/09/01", centerApproved: true, notes: `انتصاب با مصوبه‌ی ${"SCN-ش-۱۴۰۵/۰۹"}`,
    }));
    for (const m of matches) {
      const mine = m.person.id === chosen.person.id;
      await updateCandidate(added.get(m.person.id)!, SS.candidateSchema.parse({
        status: mine ? "selected" : "rejected", introducedAt: "1405/08/25", decidedAt: "1405/08/28", assignmentId: mine ? seat.id : null,
        note: mine
          ? m === matches[0] ? "رتبه‌ی اول فهرست" : "شورا با وجود رتبه‌ی بالاتر نفر اول، با نگاه به شناخت از مرکز و نتیجه‌ی مسیر توسعه او را برگزید"
          : "برای سمت‌های هدف بعدی در فهرست جانشینی می‌ماند",
      }));
    }
    await needService.update(user, need.id, SS.needSchema.parse({ ...needInput, status: "decided", decisionId: dSuccession.id }));
    lines.push(`تصمیم شورا: ${chosen.person.fullName} → انتصاب در «رئیس مرکز رشد» از ۱۴۰۵/۰۹/۰۱ (با تأیید مرکز)؛ سمت قبلی خودکار بسته شد`);
  }
  say("جانشین‌پروری و انتصاب", "ساماندهی و پایش ← جانشین‌پروری ← نیاز جدید ← «تطبیق» ← افزودن به فهرست ← تصمیم ← اتصال فرد و شغل", lines);
  say("پایش عملکرد دارندگان گواهینامه", "— (گام 9d هنوز ساخته نشده)", ["داده‌ای وارد نشد؛ پس از ساخت 9d به سناریو اضافه می‌شود"]);
}
