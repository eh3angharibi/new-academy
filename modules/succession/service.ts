import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { SelectOption } from "@/components/ui/select";
import type { CrudService } from "@/lib/crud";
import { formatDateFa, isoDate, todayDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound, registerTableLabels } from "@/lib/errors";
import { fullName } from "@/lib/utils";
import { postOccupants } from "@/modules/assignments/service";
import { decisionLabel } from "@/modules/certificates/service";
import { assertDecision } from "@/modules/governance-decisions/service";
import { managementLevelLabel } from "@/modules/job-titles/levels";
import { candidateStatusOf, needReasonOf, needStatusOf, type SuccessionCandidateStatus } from "./kinds";
import { needPost, rankData } from "./matching";
import { rank } from "./rules";
import type { CandidateValues, NeedDto, NeedValues, SuccessionCandidateDto } from "./schema";

registerTableLabels({ succession_needs: "نیازهای مدیریتی", succession_candidates: "نامزدهای جانشینی" });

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
const include = {
  workPost: {
    select: {
      id: true,
      isTarget: true,
      orgUnit: { select: { name: true } },
      jobTitle: { select: { name: true, level: true, family: { select: { id: true, name: true } } } },
    },
  },
  requestingUnit: { select: { id: true, name: true } },
  decision: decisionSelect,
  candidates: { select: { status: true } },
} as const;
type Row = Prisma.SuccessionNeedGetPayload<{ include: typeof include }>;

function toDto(r: Row, occupants: string[]): NeedDto {
  const t = r.workPost.jobTitle;
  return {
    id: r.id,
    post: {
      id: r.workPost.id,
      title: t.name,
      unit: r.workPost.orgUnit.name,
      familyId: t.family.id,
      family: t.family.name,
      level: t.level,
      levelLabel: managementLevelLabel(t.level),
      isTarget: r.workPost.isTarget,
    },
    occupants,
    reason: r.reason as NeedDto["reason"],
    reasonLabel: needReasonOf(r.reason).label,
    neededBy: isoDate(r.neededBy),
    requestingUnit: r.requestingUnit,
    status: r.status as NeedDto["status"],
    statusLabel: needStatusOf(r.status).label,
    decision: r.decision ? { id: r.decision.id, label: decisionLabel(r.decision) } : null,
    note: r.note,
    counts: {
      candidates: r.candidates.length,
      introduced: r.candidates.filter((c) => !["eligible", "withdrawn"].includes(c.status)).length,
      selected: r.candidates.filter((c) => c.status === "selected").length,
    },
    createdAt: r.createdAt.toISOString(),
  };
}

async function toDtos(rows: Row[]) {
  const occ = await postOccupants(rows.map((r) => r.workPostId));
  return rows.map((r) => toDto(r, occ.get(r.workPostId) ?? []));
}

/** A need is defined on a managerial target post (bylaws 3-3, D-1016). */
async function validate(d: NeedValues) {
  const post = await db.workPost.findUnique({
    where: { id: d.workPostId },
    select: { isTarget: true, jobTitle: { select: { level: true } } },
  });
  if (!post) throw badRequest("پست انتخاب‌شده معتبر نیست", { workPostId: "نامعتبر" });
  if (!post.isTarget || post.jobTitle.level > 3) {
    throw badRequest("نیاز جانشینی فقط روی «سمت هدف» مدیریتی تعریف می‌شود", { workPostId: "سمت هدف نیست" });
  }
  if (d.requestingUnitId && !(await db.orgUnit.findUnique({ where: { id: d.requestingUnitId } }))) {
    throw badRequest("واحد انتخاب‌شده معتبر نیست", { requestingUnitId: "نامعتبر" });
  }
  await assertDecision(d.decisionId);
}

const toData = (d: NeedValues) => ({
  workPostId: d.workPostId,
  reason: d.reason,
  neededBy: d.neededBy,
  requestingUnitId: d.requestingUnitId,
  status: d.status,
  decisionId: d.decisionId,
  note: d.note,
});

export const needService: CrudService<NeedValues, NeedValues, NeedDto> = {
  /** `?open=1` keeps open and reviewing needs. */
  async list(_user, query) {
    const rows = await db.successionNeed.findMany({
      where: query.get("open") === "1" ? { status: { in: ["open", "reviewing"] } } : {},
      include,
      orderBy: [{ neededBy: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
    });
    return toDtos(rows);
  },
  async get(_user, id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const r = await db.successionNeed.findUnique({ where: { id }, include });
    return r ? (await toDtos([r]))[0]! : null;
  },
  async create(user, values) {
    await validate(values);
    const r = await db.successionNeed.create({ data: toData(values) });
    return (await this.get(user, r.id))!;
  },
  async update(user, id, values) {
    const before = await db.successionNeed.findUnique({ where: { id }, select: { workPostId: true } });
    if (!before) throw notFound();
    if (
      before.workPostId !== values.workPostId &&
      (await db.successionCandidate.count({ where: { needId: id } }))
    ) {
      throw conflict("سمت نیازی که نامزد دارد عوض نمی‌شود", { workPostId: "ثابت" });
    }
    await validate(values);
    await db.successionNeed.update({ where: { id }, data: toData(values) });
    return (await this.get(user, id))!;
  },
  async remove(_user, id) {
    await db.successionNeed.delete({ where: { id } });
  },
};

// ── Candidates ──

const candInclude = {
  person: { select: { id: true, firstName: true, lastName: true } },
  certificate: { select: { id: true, number: true, level: true } },
  assignment: {
    select: {
      id: true,
      effectiveFrom: true,
      workPost: { select: { jobTitle: { select: { name: true } }, orgUnit: { select: { name: true } } } },
    },
  },
} as const;
type CandRow = Prisma.SuccessionCandidateGetPayload<{ include: typeof candInclude }>;

const assignmentLabel = (a: NonNullable<CandRow["assignment"]>) =>
  `${a.workPost.jobTitle.name} — ${a.workPost.orgUnit.name} (از ${formatDateFa(a.effectiveFrom)})`;

const candDto = (c: CandRow): SuccessionCandidateDto => ({
  id: c.id,
  needId: c.needId,
  person: { id: c.person.id, fullName: fullName(c.person) },
  certificate: c.certificate
    ? {
        id: c.certificate.id,
        number: c.certificate.number,
        levelLabel: managementLevelLabel(c.certificate.level),
      }
    : null,
  source: c.source as "system" | "manual",
  rankScore: c.rankScore === null ? null : Number(c.rankScore),
  rankReasons: c.rankReasons,
  status: c.status as SuccessionCandidateStatus,
  statusLabel: candidateStatusOf(c.status).label,
  introducedAt: isoDate(c.introducedAt),
  decidedAt: isoDate(c.decidedAt),
  assignment: c.assignment ? { id: c.assignment.id, label: assignmentLabel(c.assignment) } : null,
  note: c.note,
});

export async function listCandidates(needId: string) {
  const rows = await db.successionCandidate.findMany({
    where: { needId },
    include: candInclude,
    orderBy: [{ rankScore: { sort: "desc", nulls: "last" } }, { createdAt: "asc" }],
  });
  return rows.map(candDto);
}

export async function getCandidate(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await db.successionCandidate.findUnique({ where: { id }, include: candInclude });
  return r ? candDto(r) : null;
}

/**
 * Shortlists a person for a need with a rank snapshot. «system» when they hold a valid certificate the
 * matcher would offer (same level or one below), otherwise «manual» (D-1017).
 */
export async function addCandidate(needId: string, personId: string) {
  const { workPost, candidates } = await needPost(needId);
  if (candidates.some((c) => c.personId === personId)) {
    throw conflict("این فرد در فهرست همین نیاز هست", { personId: "تکراری" });
  }
  if (!(await db.personProfile.findUnique({ where: { id: personId }, select: { id: true } }))) {
    throw badRequest("فرد انتخاب‌شده معتبر نیست", { personId: "نامعتبر" });
  }
  const level = workPost.jobTitle.level;
  const cert = await db.professionalCertificate.findFirst({
    // «معتبر و منقضی‌نشده», as the matcher offers it (D-1017).
    where: {
      personId,
      familyId: workPost.jobTitle.familyId,
      status: "valid",
      expiresAt: { gte: todayDate() },
    },
    select: { id: true, level: true },
  });
  const r = rank({
    targetPostId: workPost.id,
    targetLevel: level,
    ...(await rankData([personId])).get(personId)!,
  });
  const offered = !!cert && (cert.level === level || cert.level === level + 1);
  const created = await db.successionCandidate.create({
    data: {
      needId,
      personId,
      certificateId: cert?.id ?? null,
      source: offered ? "system" : "manual",
      rankScore: r.total,
      rankReasons: r.reasons.join("، ") || null,
    },
  });
  await db.successionNeed.updateMany({
    where: { id: needId, status: "open" },
    data: { status: "reviewing" },
  });
  return created.id;
}

/** Status, dates, note and the realising appointment (same person, same post). */
export async function updateCandidate(id: string, v: CandidateValues) {
  const c = await db.successionCandidate.findUnique({
    where: { id },
    select: { personId: true, need: { select: { workPostId: true } } },
  });
  if (!c) throw notFound();
  if (v.assignmentId) {
    const a = await db.personJobAssignment.findUnique({
      where: { id: v.assignmentId },
      select: { personId: true, workPostId: true },
    });
    if (!a || a.personId !== c.personId || a.workPostId !== c.need.workPostId) {
      throw badRequest("انتصاب باید از همین فرد روی همین سمت باشد", { assignmentId: "نامعتبر" });
    }
  }
  if (v.assignmentId && v.status !== "selected") {
    throw badRequest("انتصاب فقط برای نامزد «انتخاب‌شده» ثبت می‌شود", {
      assignmentId: "وضعیت انتخاب‌شده نیست",
    });
  }
  await db.successionCandidate.update({
    where: { id },
    data: {
      status: v.status,
      introducedAt: v.introducedAt,
      decidedAt: v.decidedAt,
      assignmentId: v.assignmentId,
      note: v.note,
    },
  });
}

/** The person's appointments on the need's post (to link a selection to). */
export async function assignmentOptions(candidateId: string): Promise<SelectOption[]> {
  const c = await db.successionCandidate.findUnique({
    where: { id: candidateId },
    select: { personId: true, need: { select: { workPostId: true } } },
  });
  if (!c) return [];
  const rows = await db.personJobAssignment.findMany({
    where: { personId: c.personId, workPostId: c.need.workPostId },
    select: candInclude.assignment.select,
    orderBy: { effectiveFrom: "desc" },
  });
  return rows.map((a) => ({ value: a.id, label: assignmentLabel(a) }));
}

/** Managerial target posts as «عنوان — واحد» options. */
export async function targetPostOptions(keepId?: string | null): Promise<SelectOption[]> {
  const rows = await db.workPost.findMany({
    where: {
      OR: [
        { isTarget: true, isActive: true, jobTitle: { level: { lte: 3 } } },
        ...(keepId ? [{ id: keepId }] : []),
      ],
    },
    select: { id: true, jobTitle: { select: { name: true } }, orgUnit: { select: { name: true } } },
    orderBy: [{ orgUnit: { name: "asc" } }, { jobTitle: { name: "asc" } }],
  });
  return rows.map((p) => ({ value: p.id, label: `${p.jobTitle.name} — ${p.orgUnit.name}` }));
}
