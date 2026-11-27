/**
 * Stage 4 — organizing (demo decision → روح‌الله's certificate → automatic core membership → a core
 * program → a succession need, matched by the real engine, candidate introduced but NOT appointed)
 * and the personal panel (demo viewer account linked to احسان, a message and a rating).
 */
import type { CurrentUser } from "../../lib/auth/session";
import { adminUser, app } from "../scenario/common";
import { HR, NOTE, P } from "./data";
import { candidateOf } from "./s2-centres";
import { personId, type Ctx } from "./s1-org";

export const DEMO_VIEWER_MOBILE = "09120000005";

export async function stage4(ctx: Ctx, log: (s: string) => void) {
  const db = await app();
  const user = await adminUser();
  const { decisionSchema } = await import("../../modules/governance-decisions/schema");
  const { decisionService } = await import("../../modules/governance-decisions/service");
  const CS = await import("../../modules/certificates/schema");
  const { certificateService } = await import("../../modules/certificates/service");
  const { issueCertificate } = await import("../../modules/certificates/workflow");
  const PS = await import("../../modules/cores/schema");
  const { programService, saveAttendance } = await import("../../modules/cores/programs");
  const { proposalService } = await import("../../modules/cores/proposals");
  const SS = await import("../../modules/succession/schema");
  const { needService, addCandidate, updateCandidate } = await import("../../modules/succession/service");
  const { matchNeed } = await import("../../modules/succession/matching");
  const { linkAccount } = await import("../../modules/person-accounts/service");
  const { sendMessage, replyAsCentre } = await import("../../modules/center-messages/service");
  const { newMessageSchema, postSchema } = await import("../../modules/center-messages/schema");
  const { saveMyFeedback, myFeedback } = await import("../../modules/system-feedback/service");
  const { feedbackSchema } = await import("../../modules/system-feedback/schema");

  const hr = await db.jobFamily.findFirstOrThrow({ where: { name: HR } });
  const rouhollah = personId(ctx, "rouhollah");
  const decision = await decisionService.create(user, decisionSchema.parse({
    body: "committee", familyId: hr.id, number: `${P}/ک-۱`, decidedAt: "1405/08/15",
    subject: `مصوبه‌ی نمایشی صدور گواهینامه‌ی روح‌الله کاظمی (${NOTE})`, description: NOTE,
  }));
  ctx.decision = decision.id;

  // Certificates through the real issue rules: روح‌الله (appointment centre, HR × level 2) and
  // مهدی (Chamran 1 HR, HR × level 3) — both «تأیید برای انتصاب» with the gate passed.
  const decision2 = await decisionService.create(user, decisionSchema.parse({
    body: "committee", familyId: hr.id, number: `${P}/ک-۲`, decidedAt: "1405/08/15",
    subject: `مصوبه‌ی نمایشی صدور گواهینامه‌ی مهدی فرهادی (${NOTE})`, description: NOTE,
  }));
  const numbers: string[] = [];
  for (const [k, centre, level, d] of [["rouhollah", "am", 2, decision.id], ["mehdi", "ch1-hr", 3, decision2.id]] as const) {
    const cert = await certificateService.create(user, CS.certificateSchema.parse({
      personId: personId(ctx, k), familyId: hr.id, level, candidateId: candidateOf(ctx, centre, k),
      centerHeadName: `رئیس مرکز (${P})`, centerHeadSignedAt: "1405/08/16",
      committeeChairName: `رئیس کمیته‌ی عالی (${P})`, committeeChairSignedAt: "1405/08/16", note: NOTE,
    }));
    numbers.push((await issueCertificate(user, cert.id, CS.issueSchema.parse({ decisionId: d, issuedAt: "1405/08/18" }))).number);
    ctx[`certificate:${k}`] = cert.id;
  }
  const number = numbers.join(" و ");

  // The core and the membership come from the issue itself (D-1013); only a program is added.
  const core = await db.expertCore.findFirst({ where: { familyId: hr.id, level: null }, include: { memberships: { where: { status: "active" } } } });
  if (core) {
    ctx.core = core.id;
    const program = await programService.create(user, PS.programSchema.parse({
      coreId: core.id, kind: "meeting", title: `${P} — نشست نمایشی هسته`, heldOn: "1405/08/25", hours: 2, status: "held",
      outcomes: NOTE, inviteMembers: true,
    }));
    await saveAttendance(program.id, PS.attendanceSchema.parse({ cells: core.memberships.map((m) => ({ personId: m.personId, status: "present" })) }));
    const decision3 = await decisionService.create(user, decisionSchema.parse({
      body: "committee", familyId: hr.id, number: `${P}/ک-۳`, decidedAt: "1405/08/28",
      subject: `مصوبه‌ی نمایشی تصویب پیشنهاد هسته (${NOTE})`, description: NOTE,
    }));
    await proposalService.create(user, PS.proposalSchema.parse({
      coreId: core.id, programId: program.id, kind: "proposal", title: `${P} — فرم یکسان ارزیابی عملکرد برای شرکت‌ها`,
      description: NOTE, raisedOn: "1405/08/25", status: "approved", decisionId: decision3.id, authorIds: [rouhollah],
    }));
    await proposalService.create(user, PS.proposalSchema.parse({
      coreId: core.id, programId: program.id, kind: "challenge", title: `${P} — نبود داده‌ی یکپارچه‌ی جبران خدمات`,
      description: NOTE, raisedOn: "1405/08/25", status: "referred", authorIds: [personId(ctx, "mehdi")],
    }));
  }

  const need = await needService.create(user, SS.needSchema.parse({
    workPostId: ctx.postTarget, reason: "planned", neededBy: "1405/12/01", requestingUnitId: ctx.company, status: "open",
    note: `نیاز نمایشی — ${NOTE}`,
  }));
  ctx.need = need.id;
  const matches = await matchNeed(need.id);
  // The top-ranked holder is introduced to the council; the rest stay «واجد شرایط». No decision, no appointment.
  for (const [i, m] of matches.entries()) {
    const id = await addCandidate(need.id, m.person.id);
    if (i === 0) {
      await updateCandidate(id, SS.candidateSchema.parse({ status: "introduced", introducedAt: "1405/09/01", note: `معرفی نمایشی؛ تصمیم و انتصاب ثبت نشده — ${NOTE}` }));
    }
  }

  // Personal panel: the seeded demo viewer account ↔ احسان (manual link, D-1704).
  const viewer = await db.user.findUnique({ where: { mobile: DEMO_VIEWER_MOBILE } });
  const lines: string[] = [];
  if (viewer) {
    const linked = await db.personProfile.findFirst({ where: { userId: viewer.id }, select: { legacyId: true } });
    if (linked && !linked.legacyId?.startsWith(`${P}:`)) {
      lines.push("حساب مشاهده‌گر نمونه به پرونده‌ی دیگری وصل است؛ اتصال نمایشی انجام نشد");
    } else {
      await linkAccount(personId(ctx, "ehsan"), DEMO_VIEWER_MOBILE, user);
      const asViewer = { ...user, id: viewer.id, firstName: viewer.firstName, lastName: viewer.lastName, role: { slug: "viewer", name: "مشاهده‌گر", isSuper: false } } as CurrentUser;
      const msg = await sendMessage(asViewer, personId(ctx, "ehsan"), newMessageSchema.parse({
        subject: `${P} — پرسش درباره‌ی دوره‌ی جبران خدمات`, body: `لایسنس دوره را دریافت کردم؛ زمان آزمون پایانی چه وقت است؟ (${NOTE})`,
      }));
      await replyAsCentre(user, msg, postSchema.parse({ body: `آزمون پس از پایان ویدئوها اعلام می‌شود. (${NOTE})` }));
      if (!(await myFeedback(viewer.id))) {
        await saveMyFeedback(asViewer, feedbackSchema.parse({ rating: 4, comment: `${P} — نظر نمایشی: پنل شخصی خوانا است.` }));
      }
      lines.push("حساب مشاهده‌گر نمونه به پرونده‌ی احسان وصل شد؛ ۱ پیام با پاسخ و ۱ نظر ستاره‌ای");
    }
  }
  log(`ساماندهی: مصوبه‌ی نمایشی، گواهینامه‌های ${number} برای روح‌الله و مهدی، ${core ? "هسته‌ی خودکار + یک نشست" : "بدون هسته"}، نیاز جانشینی با ${matches.length} نامزدِ موتور تطبیق (معرفی‌شده، بدون انتصاب)\n   ${lines.join("\n   ")}`);
}
