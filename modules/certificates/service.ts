import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { formatDateFa, isoDate, todayDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound, registerFieldLabels, registerTableLabels } from "@/lib/errors";
import { fullName } from "@/lib/utils";
import { recommendationOf } from "@/modules/assessment-centers/kinds";
import { authorityOf } from "@/modules/governance-decisions/kinds";
import { assertDecision } from "@/modules/governance-decisions/service";
import { assertJobFamily } from "@/modules/job-families/service";
import { managementLevelLabel } from "@/modules/job-titles/levels";
import {
  certEventKindOf,
  certState,
  certStateOf,
  EXPIRING_DAYS,
  type CertEventKind,
  type CertStatus,
} from "./kinds";
import { failedChecks, issueChecks, type SourceResult } from "./rules";
import type {
  CertEventDto,
  CertificateDetailDto,
  CertificateDto,
  CertificateValues,
  SourceOption,
} from "./schema";

registerTableLabels({ professional_certificates: "گواهینامه‌ها", certificate_events: "سوابق گواهینامه" });
registerFieldLabels({ overrideReason: "دلیل عبور از پیش‌شرط" });

const decisionSelect = {
  select: {
    id: true,
    number: true,
    decidedAt: true,
    subject: true,
    body: true,
    family: { select: { name: true } },
  },
} as const;
const candidateSelect = {
  select: {
    id: true,
    personId: true,
    finalizedAt: true,
    gatePassed: true,
    recommendation: true,
    finalScore: true,
    center: { select: { id: true, title: true } },
    targetJobTitle: { select: { name: true, level: true, family: { select: { id: true, name: true } } } },
  },
} as const;
const linkSelect = { select: { id: true, number: true, level: true } } as const;

const include = {
  person: { select: { id: true, firstName: true, lastName: true, nationalId: true } },
  family: { select: { id: true, name: true } },
  candidate: candidateSelect,
  decision: decisionSelect,
  previous: linkSelect,
  next: linkSelect,
  _count: { select: { events: { where: { kind: "renewed" } } } },
} as const;
type Row = Prisma.ProfessionalCertificateGetPayload<{ include: typeof include }>;
type DecisionRow = Prisma.GovernanceDecisionGetPayload<typeof decisionSelect>;
type CandidateRow = Prisma.AssessmentCandidateGetPayload<typeof candidateSelect>;

export const decisionLabel = (d: DecisionRow) =>
  `${d.number} — ${formatDateFa(d.decidedAt)} — ${d.subject} (${authorityOf(d.body, d.family)})`;

/** The candidate row as the prerequisite rules see it. */
export function sourceOf(c: CandidateRow | null): SourceResult | null {
  if (!c) return null;
  return {
    finalized: !!c.finalizedAt,
    gatePassed: c.gatePassed,
    recommendation: c.recommendation,
    recommendationLabel: c.recommendation ? recommendationOf(c.recommendation).label : null,
    targetFamilyId: c.targetJobTitle.family.id,
    targetFamilyName: c.targetJobTitle.family.name,
    targetLevel: c.targetJobTitle.level,
    targetLevelLabel: managementLevelLabel(c.targetJobTitle.level),
  };
}

const DAY = 86_400_000;

function toDto(r: Row, today = todayDate()): CertificateDto {
  const expiresAt = isoDate(r.expiresAt);
  const state = certState(r.status, expiresAt, isoDate(today)!);
  const link = (l: Row["previous"]) =>
    l ? { id: l.id, number: l.number, levelLabel: managementLevelLabel(l.level) } : null;
  return {
    id: r.id,
    number: r.number,
    person: { id: r.person.id, fullName: fullName(r.person), nationalId: r.person.nationalId },
    family: r.family,
    level: r.level,
    levelLabel: managementLevelLabel(r.level),
    status: r.status as CertStatus,
    state,
    stateLabel: certStateOf(state).label,
    issuedAt: isoDate(r.issuedAt),
    expiresAt,
    daysLeft:
      r.status === "valid" && r.expiresAt
        ? Math.round((r.expiresAt.getTime() - today.getTime()) / DAY)
        : null,
    endedAt: isoDate(r.endedAt),
    endReason: r.endReason,
    renewals: r._count.events,
    candidate: r.candidate
      ? {
          id: r.candidate.id,
          centerId: r.candidate.center.id,
          centerTitle: r.candidate.center.title,
          finalScore: r.candidate.finalScore === null ? null : Number(r.candidate.finalScore),
          recommendationLabel: r.candidate.recommendation
            ? recommendationOf(r.candidate.recommendation).label
            : null,
          targetTitle: r.candidate.targetJobTitle.name,
        }
      : null,
    decision: r.decision ? { id: r.decision.id, label: decisionLabel(r.decision) } : null,
    overrideReason: r.overrideReason,
    centerHeadName: r.centerHeadName,
    centerHeadSignedAt: isoDate(r.centerHeadSignedAt),
    committeeChairName: r.committeeChairName,
    committeeChairSignedAt: isoDate(r.committeeChairSignedAt),
    previous: link(r.previous),
    next: link(r.next),
    checks: issueChecks(r, sourceOf(r.candidate)),
    note: r.note,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

export async function getCertificateDto(id: string): Promise<CertificateDetailDto | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await db.professionalCertificate.findUnique({
    where: { id },
    include: {
      ...include,
      events: {
        include: { decision: decisionSelect, actor: { select: { firstName: true, lastName: true } } },
        orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
      },
    },
  });
  if (!r) return null;
  const events: CertEventDto[] = r.events.map((e) => ({
    id: e.id,
    kind: e.kind as CertEventKind,
    kindLabel: certEventKindOf(e.kind).label,
    occurredAt: isoDate(e.occurredAt)!,
    decision: e.decision ? { id: e.decision.id, label: decisionLabel(e.decision) } : null,
    detail: e.detail,
    note: e.note,
    actor: e.actor ? fullName(e.actor) : null,
  }));
  return { ...toDto(r), events };
}

/** The linked result must be the same person's and finalized (D-1006). */
async function validate(d: CertificateValues, exceptId?: string) {
  if (!(await db.personProfile.findUnique({ where: { id: d.personId }, select: { id: true } }))) {
    throw badRequest("فرد انتخاب‌شده معتبر نیست", { personId: "گزینه‌ی انتخاب‌شده معتبر نیست" });
  }
  await assertJobFamily(d.familyId);
  await assertDecision(d.decisionId);
  const live = await db.professionalCertificate.findFirst({
    where: {
      personId: d.personId,
      familyId: d.familyId,
      status: { in: ["pending", "valid"] },
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    select: { number: true, status: true },
  });
  if (live) {
    throw conflict(
      live.status === "valid"
        ? `این فرد در این گروه شغلی گواهینامه‌ی معتبر دارد (${live.number}); برای تغییر سطح از «ارتقا» یا «تنزل» استفاده کنید`
        : "برای این فرد در این گروه شغلی یک گواهینامه‌ی در انتظار صدور ثبت شده است",
      { familyId: "تکراری" },
    );
  }
  let candidate: CandidateRow | null = null;
  if (d.candidateId) {
    candidate = await db.assessmentCandidate.findUnique({ where: { id: d.candidateId }, ...candidateSelect });
    if (!candidate || candidate.personId !== d.personId) {
      throw badRequest("نتیجه‌ی کانون باید متعلق به همین فرد باشد", { candidateId: "نامعتبر" });
    }
  }
  const failed = failedChecks(issueChecks(d, sourceOf(candidate)));
  if (failed.length && !d.overrideReason) {
    throw badRequest("پیش‌شرط‌های صدور کامل نیست؛ دلیل عبور از آن‌ها را بنویسید", {
      overrideReason: failed.map((c) => c.label).join("، "),
    });
  }
}

/**
 * The prerequisites (D-1006) re-checked against the result as it is now, at issue time: the linked
 * result may have been reopened or changed since the pending certificate was saved. Returns the
 * failed checks' labels when no override reason was recorded, else an empty list.
 */
export async function unmetIssueChecks(c: {
  familyId: string;
  level: number;
  candidateId: string | null;
  overrideReason: string | null;
}): Promise<string[]> {
  if (c.overrideReason?.trim()) return [];
  const candidate = c.candidateId
    ? await db.assessmentCandidate.findUnique({ where: { id: c.candidateId }, ...candidateSelect })
    : null;
  return failedChecks(issueChecks(c, sourceOf(candidate))).map((x) => x.label);
}

const toData = (d: CertificateValues) => ({
  personId: d.personId,
  familyId: d.familyId,
  level: d.level,
  candidateId: d.candidateId,
  decisionId: d.decisionId,
  overrideReason: d.overrideReason,
  centerHeadName: d.centerHeadName,
  centerHeadSignedAt: d.centerHeadSignedAt,
  committeeChairName: d.committeeChairName,
  committeeChairSignedAt: d.committeeChairSignedAt,
  note: d.note,
});

async function assertPending(id: string) {
  const r = await db.professionalCertificate.findUnique({ where: { id }, select: { status: true } });
  if (!r) throw notFound();
  if (r.status !== "pending") {
    throw badRequest(
      "گواهینامه‌ی صادرشده ویرایش یا حذف نمی‌شود؛ تغییرات با تمدید، ارتقا، تنزل یا ابطال ثبت می‌شوند",
    );
  }
}

export const certificateService: CrudService<CertificateValues, CertificateValues, CertificateDto> = {
  /** `?state=` (pending|valid|expired|ended|all) and `?personId=` narrow the list. */
  async list(_user, query) {
    const personId = query.get("personId");
    const rows = await db.professionalCertificate.findMany({
      where: personId ? { personId } : {},
      include,
      orderBy: [{ createdAt: "desc" }],
    });
    const today = todayDate();
    return filterCertificates(
      rows.map((r) => toDto(r, today)),
      query.get("state") ?? "all",
    );
  },
  async get(_user, id) {
    return getCertificateDto(id);
  },
  async create(_user, values) {
    await validate(values);
    const r = await db.professionalCertificate.create({ data: toData(values) });
    return (await getCertificateDto(r.id))!;
  },
  async update(_user, id, values) {
    await assertPending(id);
    await validate(values, id);
    await db.professionalCertificate.update({ where: { id }, data: toData(values) });
    return (await getCertificateDto(id))!;
  },
  async remove(_user, id) {
    await assertPending(id);
    await db.professionalCertificate.delete({ where: { id } });
  },
};

/** A list filter of `CERT_FILTERS` applied to loaded certificates. */
export function filterCertificates(all: CertificateDto[], state: string): CertificateDto[] {
  if (state === "all") return all;
  if (state === "ended") return all.filter((c) => ["upgraded", "downgraded", "revoked"].includes(c.state));
  if (state === "expiring") {
    return all.filter((c) => c.state === "valid" && c.daysLeft !== null && c.daysLeft <= EXPIRING_DAYS);
  }
  return all.filter((c) => c.state === state);
}

/** Finalized assessment results (newest first) to link a certificate to; the form filters by person. */
export async function sourceOptions(keepId?: string | null): Promise<SourceOption[]> {
  const rows = await db.assessmentCandidate.findMany({
    where: { OR: [{ finalizedAt: { not: null } }, ...(keepId ? [{ id: keepId }] : [])] },
    select: {
      id: true,
      personId: true,
      finalizedAt: true,
      recommendation: true,
      center: { select: { title: true } },
      targetJobTitle: { select: { name: true } },
    },
    orderBy: { finalizedAt: "desc" },
  });
  return rows.map((c) => ({
    value: c.id,
    personId: c.personId,
    label: `${c.center.title} — سمت هدف ${c.targetJobTitle.name}${
      c.recommendation ? ` — ${recommendationOf(c.recommendation).label}` : ""
    }${c.finalizedAt ? ` (${formatDateFa(c.finalizedAt)})` : ""}`,
  }));
}
