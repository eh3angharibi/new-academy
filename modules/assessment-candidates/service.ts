import "server-only";
import {
  recordCandidateStatus,
  removeCandidateEvents,
  syncNominationEvent,
} from "@/modules/person-events/service";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { isoDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound, registerTableLabels } from "@/lib/errors";
import { fullName } from "@/lib/utils";
import {
  RATING_ROLES,
  SNAPSHOT_OPEN,
  candidateStatusOf,
  recommendationOf,
  type Recommendation,
  type CandidateStatus,
} from "@/modules/assessment-centers/kinds";
import { resolveCompetencyModelId } from "@/modules/competency-models/workflow";
import { managementLevelLabel } from "@/modules/job-titles/levels";
import type { CandidateDto, CandidateValues } from "./schema";

registerTableLabels({
  assessment_candidates: "شرکت‌کنندگان کانون",
  assessment_candidate_assessors: "ارزیابان شرکت‌کننده",
});

const unit = { select: { id: true, name: true } } as const;
const include = {
  center: { select: { id: true, code: true, title: true } },
  person: { select: { id: true, firstName: true, lastName: true, nationalId: true, mobile: true } },
  targetJobTitle: { select: { id: true, name: true, level: true, family: { select: { name: true } } } },
  targetUnit: unit,
  nominatingUnit: unit,
  competencyModel: { select: { id: true, name: true, version: true } },
  assessors: { include: { assessor: { select: { id: true, firstName: true, lastName: true } } } },
} as const;
type Row = Prisma.AssessmentCandidateGetPayload<{ include: typeof include }>;

const toDto = (r: Row): CandidateDto => ({
  id: r.id,
  center: r.center,
  person: {
    id: r.person.id,
    fullName: fullName(r.person),
    nationalId: r.person.nationalId,
    mobile: r.person.mobile,
  },
  targetJobTitle: {
    id: r.targetJobTitle.id,
    name: r.targetJobTitle.name,
    familyName: r.targetJobTitle.family.name,
    level: r.targetJobTitle.level,
    levelLabel: managementLevelLabel(r.targetJobTitle.level),
  },
  targetUnit: r.targetUnit,
  nominatingUnit: r.nominatingUnit,
  nominationLetterNo: r.nominationLetterNo,
  nominationLetterDate: isoDate(r.nominationLetterDate),
  model: r.competencyModel,
  status: candidateStatusOf(r.status).value as CandidateStatus,
  statusLabel: candidateStatusOf(r.status).label,
  result: {
    finalScore: r.finalScore === null ? null : r.finalScore.toNumber(),
    recommendation: r.recommendation ? (recommendationOf(r.recommendation).value as Recommendation) : null,
    recommendationLabel: r.recommendation ? recommendationOf(r.recommendation).label : null,
    finalized: !!r.finalizedAt,
  },
  note: r.note,
  assessors: r.assessors
    .map((a) => ({
      assessorId: a.assessor.id,
      fullName: fullName(a.assessor),
      hasConflict: a.hasConflict,
      conflictNote: a.conflictNote,
    }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "fa")),
  createdAt: r.createdAt.toISOString(),
  updatedAt: r.updatedAt.toISOString(),
});

export async function getCandidateDto(id: string) {
  const r = await db.assessmentCandidate.findUnique({ where: { id }, include });
  return r ? toDto(r) : null;
}

/**
 * References and centre rules (D-808): the centre is open (not closed / cancelled) for new
 * people, a person appears once per centre, units and title exist, and assigned assessors are
 * rating members (lead / assessor / psychologist) of this centre team.
 */
async function validate(d: CandidateValues, exceptId?: string) {
  const center = await db.assessmentCenter.findUnique({
    where: { id: d.centerId },
    select: {
      status: true,
      entryPathId: true,
      team: { select: { assessorId: true, role: true, assessor: { select: { personId: true } } } },
    },
  });
  if (!center) throw badRequest("کانون معتبر نیست", { centerId: "کانون یافت نشد" });
  if (!exceptId && (center.status === "closed" || center.status === "cancelled")) {
    throw conflict("به کانون بسته‌شده یا لغوشده شرکت‌کننده‌ی جدید اضافه نمی‌شود");
  }
  const dup = await db.assessmentCandidate.findFirst({
    where: { centerId: d.centerId, personId: d.personId, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { id: true },
  });
  if (dup) throw conflict("این فرد قبلاً در همین کانون ثبت شده است", { personId: "تکراری" });
  const [person, title, units] = await Promise.all([
    db.personProfile.findUnique({ where: { id: d.personId }, select: { id: true } }),
    db.jobTitle.findUnique({ where: { id: d.targetJobTitleId }, select: { familyId: true, level: true } }),
    db.orgUnit.findMany({
      where: { id: { in: [d.targetUnitId, d.nominatingUnitId].filter((x): x is string => !!x) } },
      select: { id: true },
    }),
  ]);
  if (!person) throw badRequest("فرد معتبر نیست", { personId: "گزینه‌ی انتخاب‌شده معتبر نیست" });
  if (!title) throw badRequest("عنوان شغل هدف معتبر نیست", { targetJobTitleId: "گزینه‌ی نامعتبر" });
  for (const field of ["targetUnitId", "nominatingUnitId"] as const) {
    if (d[field] && !units.some((u) => u.id === d[field])) {
      throw badRequest("واحد سازمانی معتبر نیست", { [field]: "گزینه‌ی انتخاب‌شده معتبر نیست" });
    }
  }
  d.assessors.forEach((a, i) => {
    const member = center.team.find((t) => t.assessorId === a.assessorId);
    if (!member || !RATING_ROLES.includes(member.role as never)) {
      throw badRequest("فقط سرارزیاب، ارزیاب یا روانشناسِ تیم همین کانون تخصیص داده می‌شود", {
        [`assessors.${i}.assessorId`]: "عضو ارزیاب تیم این کانون نیست",
      });
    }
    // Conflict of interest at its plainest (DOMAIN ۵): an assessor never rates their own record.
    if (member.assessor.personId === d.personId) {
      throw badRequest("ارزیاب نمی‌تواند ارزیاب پرونده‌ی خودش باشد", {
        [`assessors.${i}.assessorId`]: "همین فرد است",
      });
    }
  });
  return { entryPathId: center.entryPathId, title };
}

async function save(values: CandidateValues, actorId: string, id?: string) {
  const { entryPathId, title } = await validate(values, id);
  const before = id
    ? await db.assessmentCandidate.findUnique({
        where: { id },
        select: { status: true, competencyModelId: true },
      })
    : null;
  if (id && !before) throw notFound();
  // «نهایی‌شده» is set and cleared only by the integration session (D-811).
  if ((before?.status === "finalized") !== (values.status === "finalized")) {
    throw conflict(
      before?.status === "finalized"
        ? "نتیجه‌ی این فرد نهایی شده است؛ برای تغییر وضعیت ابتدا نتیجه را در جلسه‌ی یکپارچه‌سازی بازگشایی کنید"
        : "وضعیت «نهایی‌شده» فقط با نهایی‌سازی در جلسه‌ی یکپارچه‌سازی ثبت می‌شود",
      { status: "از جلسه‌ی یکپارچه‌سازی" },
    );
  }
  if (id) {
    // An assessor who already rated the person stays assigned and cannot turn conflicted.
    const keep = new Set(values.assessors.filter((a) => !a.hasConflict).map((a) => a.assessorId));
    const rated = await db.assessmentRating.findMany({
      where: { candidateId: id },
      select: { assessorId: true },
      distinct: ["assessorId"],
    });
    if (rated.some((r) => !keep.has(r.assessorId))) {
      throw conflict(
        "ارزیابی که برای این فرد نمره ثبت کرده نمی‌تواند حذف شود یا تعارض اعلام کند؛ ابتدا نمره‌هایش را پاک کنید",
      );
    }
  }
  // The model snapshot follows the target until the person has been assessed (D-808).
  const open =
    !before || SNAPSHOT_OPEN.includes(values.status) || SNAPSHOT_OPEN.includes(before.status as never);
  const competencyModelId = open
    ? await resolveCompetencyModelId({ familyId: title.familyId, level: title.level, entryPathId })
    : before!.competencyModelId;
  const data = {
    centerId: values.centerId,
    personId: values.personId,
    targetJobTitleId: values.targetJobTitleId,
    targetUnitId: values.targetUnitId,
    nominatingUnitId: values.nominatingUnitId,
    nominationLetterNo: values.nominationLetterNo?.trim() || null,
    nominationLetterDate: values.nominationLetterDate,
    competencyModelId,
    status: values.status,
    note: values.note?.trim() || null,
  };
  const assessors = {
    create: values.assessors.map((a) => ({
      assessorId: a.assessorId,
      hasConflict: a.hasConflict,
      conflictNote: a.hasConflict ? a.conflictNote?.trim() || null : null,
    })),
  };
  const r = id
    ? await db.assessmentCandidate.update({
        where: { id },
        data: { ...data, assessors: { deleteMany: {}, ...assessors } },
      })
    : await db.assessmentCandidate.create({ data: { ...data, assessors } });
  // Report card (D-812): the nomination, and every status move after it.
  await syncNominationEvent(r.id, actorId);
  if (before && before.status !== values.status) await recordCandidateStatus(r.id, values.status, actorId);
  return (await getCandidateDto(r.id))!;
}

export const candidateService: CrudService<CandidateValues, CandidateValues, CandidateDto> = {
  /** `?centerId=` (the centre page) or `?personId=` (a person's record). */
  async list(_user, query) {
    const centerId = query.get("centerId");
    const personId = query.get("personId");
    const rows = await db.assessmentCandidate.findMany({
      where: { ...(centerId ? { centerId } : {}), ...(personId ? { personId } : {}) },
      include,
      orderBy: [{ person: { lastName: "asc" } }, { person: { firstName: "asc" } }],
    });
    return rows.map(toDto);
  },

  async get(_user, id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    return getCandidateDto(id);
  },

  create: (user, values) => save(values, user.id),

  async update(user, id, values) {
    const cur = await db.assessmentCandidate.findUnique({ where: { id }, select: { centerId: true } });
    if (!cur) throw notFound();
    if (cur.centerId !== values.centerId) throw badRequest("کانون شرکت‌کننده قابل تغییر نیست");
    return save(values, user.id, id);
  },

  async remove(_user, id) {
    const c = await db.assessmentCandidate.findUnique({ where: { id }, select: { finalizedAt: true } });
    if (c?.finalizedAt) throw conflict("نتیجه‌ی این فرد نهایی شده است و حذف نمی‌شود");
    // Ratings and the profile go with the candidate (cascade). Quality reviews filled by the candidate reference it with Restrict → Persian 409.
    await db.assessmentCandidate.delete({ where: { id } });
    await removeCandidateEvents(id);
  },
};
