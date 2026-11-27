import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CurrentUser } from "@/lib/auth/session";
import { dateToJalali, formatDateFa, isoDate, todayDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound } from "@/lib/errors";
import { managementLevelLabel } from "@/modules/job-titles/levels";
import { syncPersonCoresSafely } from "@/modules/cores/membership";
import { assertDecision } from "@/modules/governance-decisions/service";
import { recordPersonEvent } from "@/modules/person-events/service";
import { CERT_NAME, certEventKindOf, certNumber, certState, validityEnd } from "./kinds";
import { allowedActions, renewalStart, targetLevel } from "./rules";
import { unmetIssueChecks } from "./service";
import type { ActionValues, IssueValues } from "./schema";

type Tx = Prisma.TransactionClient;

/** Next free «سال-شماره» of the issue year (unique index guards races; the caller retries). */
async function nextNumber(tx: Tx, issuedAt: Date) {
  const year = dateToJalali(issuedAt).jy;
  const last = await tx.professionalCertificate.findFirst({
    where: { number: { startsWith: `${year}-` } },
    orderBy: { number: "desc" },
    select: { number: true },
  });
  const seq = last?.number ? Number(last.number.slice(String(year).length + 1)) + 1 : 1;
  return certNumber(year, seq);
}

/** Runs a numbering transaction, retrying a few times when two issues race for one number. */
async function withNumbering<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.$transaction(fn);
    } catch (e) {
      const dup = (e as { code?: string }).code === "P2002";
      if (!dup || attempt >= 4) throw e;
    }
  }
}

const describe = (c: { familyName: string; level: number }) =>
  `${CERT_NAME} گروه ${c.familyName} — سطح ${managementLevelLabel(c.level)}`;

/** Issue a pending certificate: both signatures + a decision → number, validity, history (D-1010). */
export async function issueCertificate(user: CurrentUser, id: string, v: IssueValues) {
  const c = await db.professionalCertificate.findUnique({
    where: { id },
    include: { family: { select: { name: true } } },
  });
  if (!c) throw notFound();
  if (c.status !== "pending") throw badRequest("این گواهینامه قبلاً صادر شده است");
  const missing = [
    !c.centerHeadName || !c.centerHeadSignedAt ? "امضای رئیس مرکز" : null,
    !c.committeeChairName || !c.committeeChairSignedAt ? "امضای رئیس کمیته‌ی عالی" : null,
  ].filter(Boolean);
  if (missing.length) {
    throw badRequest(`پیش از صدور، ${missing.join(" و ")} را در ویرایش گواهینامه ثبت کنید`);
  }
  const unmet = await unmetIssueChecks(c);
  if (unmet.length) {
    throw conflict(
      `پیش‌شرط‌های صدور دیگر برقرار نیست (${unmet.join("، ")})؛ نتیجه‌ی کانون پس از ثبت گواهینامه تغییر کرده یا بازگشایی شده است. گواهینامه را ویرایش و نتیجه یا دلیل عبور را به‌روز کنید`,
    );
  }
  await assertDecision(v.decisionId);
  const expiresAt = validityEnd(v.issuedAt);
  const number = await withNumbering(async (tx) => {
    const number = await nextNumber(tx, v.issuedAt);
    // Only a still-pending row is issued: a second, concurrent «صدور» finds nothing to change.
    const { count } = await tx.professionalCertificate.updateMany({
      where: { id, status: "pending" },
      data: { status: "valid", number, issuedAt: v.issuedAt, expiresAt, decisionId: v.decisionId },
    });
    if (!count) throw conflict("این گواهینامه هم‌زمان صادر شده است؛ صفحه را تازه کنید");
    await tx.certificateEvent.create({
      data: {
        certificateId: id,
        kind: "issued",
        occurredAt: v.issuedAt,
        decisionId: v.decisionId,
        detail: `شماره‌ی ${number} · معتبر تا ${formatDateFa(expiresAt)}`,
        actorId: user.id,
      },
    });
    return number;
  });
  await recordPersonEvent({
    personId: c.personId,
    kind: "certificate_issued",
    occurredAt: v.issuedAt,
    title: `صدور ${describe({ familyName: c.family.name, level: c.level })}`,
    detail: `شماره‌ی ${number} · معتبر تا ${formatDateFa(expiresAt)}`,
    refType: "certificate",
    refId: id,
    actorId: user.id,
  });
  await syncPersonCoresSafely(c.personId, c.familyId, v.issuedAt);
  return { number };
}

/**
 * Renew, upgrade, downgrade or revoke (D-1005, D-1010). Renewal extends this row; a level change
 * closes it and opens a new certificate linked through `previousId`. Returns the certificate to show.
 */
export async function applyCertificateAction(user: CurrentUser, id: string, v: ActionValues) {
  const c = await db.professionalCertificate.findUnique({
    where: { id },
    include: { family: { select: { name: true } } },
  });
  if (!c) throw notFound();
  const state = certState(c.status, isoDate(c.expiresAt), isoDate(todayDate())!);
  if (!allowedActions(state, c.level).includes(v.kind)) {
    throw badRequest(`«${certEventKindOf(v.kind).label}» برای این گواهینامه ممکن نیست`);
  }
  await assertDecision(v.decisionId);
  if (c.issuedAt && v.occurredAt < c.issuedAt) {
    throw badRequest("تاریخ نمی‌تواند پیش از صدور گواهینامه باشد", { occurredAt: "پیش از صدور" });
  }
  const what = describe({ familyName: c.family.name, level: c.level });
  const base = { occurredAt: v.occurredAt, decisionId: v.decisionId, note: v.note, actorId: user.id };
  const personEvent = {
    personId: c.personId,
    occurredAt: v.occurredAt,
    refType: "certificate",
    actorId: user.id,
  } as const;

  // Each action applies only to the row as it was read (status and validity end): a second,
  // concurrent submit of the same form changes nothing instead of renewing or closing twice.
  const unchanged = { id, status: c.status, expiresAt: c.expiresAt };
  const raced = () => conflict("این گواهینامه هم‌زمان تغییر کرده است؛ صفحه را تازه کنید");

  if (v.kind === "renewed") {
    const expiresAt = validityEnd(renewalStart(c.expiresAt!, v.occurredAt));
    const detail = `اعتبار از ${formatDateFa(c.expiresAt)} تا ${formatDateFa(expiresAt)} تمدید شد`;
    await db.$transaction(async (tx) => {
      const { count } = await tx.professionalCertificate.updateMany({
        where: unchanged,
        data: { expiresAt },
      });
      if (!count) throw raced();
      await tx.certificateEvent.create({ data: { ...base, certificateId: id, kind: "renewed", detail } });
    });
    await recordPersonEvent({
      ...personEvent,
      kind: "certificate_renewed",
      title: `تمدید ${what}`,
      detail,
      refId: id,
    });
    return id;
  }

  if (v.kind === "revoked") {
    await db.$transaction(async (tx) => {
      const { count } = await tx.professionalCertificate.updateMany({
        where: unchanged,
        data: { status: "revoked", endedAt: v.occurredAt, endReason: v.reason },
      });
      if (!count) throw raced();
      await tx.certificateEvent.create({
        data: { ...base, certificateId: id, kind: "revoked", detail: v.reason },
      });
    });
    await recordPersonEvent({
      ...personEvent,
      kind: "certificate_revoked",
      title: `ابطال ${what}`,
      detail: v.reason,
      refId: id,
    });
    await syncPersonCoresSafely(c.personId, c.familyId, v.occurredAt);
    return id;
  }

  // Upgrade / downgrade: one level, a new certificate from the decision date.
  const level = targetLevel(v.kind, c.level);
  if (v.candidateId) {
    const cand = await db.assessmentCandidate.findUnique({
      where: { id: v.candidateId },
      select: { personId: true, finalizedAt: true },
    });
    if (!cand || cand.personId !== c.personId || !cand.finalizedAt) {
      throw badRequest("نتیجه‌ی کانون باید نهایی‌شده و متعلق به همین فرد باشد", { candidateId: "نامعتبر" });
    }
  }
  const change = `از سطح ${managementLevelLabel(c.level)} به ${managementLevelLabel(level)}`;
  const expiresAt = validityEnd(v.occurredAt);
  const nextId = await withNumbering(async (tx) => {
    const { count } = await tx.professionalCertificate.updateMany({
      where: unchanged,
      data: { status: v.kind, endedAt: v.occurredAt, endReason: v.reason ?? certEventKindOf(v.kind).label },
    });
    if (!count) throw raced();
    const number = await nextNumber(tx, v.occurredAt);
    const next = await tx.professionalCertificate.create({
      data: {
        number,
        personId: c.personId,
        familyId: c.familyId,
        level,
        status: "valid",
        candidateId: v.candidateId ?? c.candidateId,
        decisionId: v.decisionId,
        centerHeadName: c.centerHeadName,
        centerHeadSignedAt: v.occurredAt,
        committeeChairName: c.committeeChairName,
        committeeChairSignedAt: v.occurredAt,
        issuedAt: v.occurredAt,
        expiresAt,
        previousId: id,
      },
    });
    await tx.certificateEvent.createMany({
      data: [
        { ...base, certificateId: id, kind: v.kind, detail: `${change} · گواهینامه‌ی جدید ${number}` },
        {
          ...base,
          certificateId: next.id,
          kind: "issued",
          detail: `در پی ${certEventKindOf(v.kind).label} ${change} از گواهینامه‌ی ${c.number} · معتبر تا ${formatDateFa(expiresAt)}`,
        },
      ],
    });
    return next.id;
  });
  await recordPersonEvent({
    ...personEvent,
    kind: v.kind === "upgraded" ? "certificate_upgraded" : "certificate_downgraded",
    title: `${certEventKindOf(v.kind).label} ${CERT_NAME} گروه ${c.family.name}`,
    detail: change,
    refId: nextId,
  });
  await syncPersonCoresSafely(c.personId, c.familyId, v.occurredAt);
  return nextId;
}
