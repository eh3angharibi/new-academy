import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { isoDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle, toPersianDigits } from "@/lib/normalize";
import { assertDistinctName } from "@/lib/unique";
import { fullName } from "@/lib/utils";
import { centerQualityOf } from "@/modules/center-reviews/quality";
import { kindsFor } from "@/modules/entry-paths/kinds";
import { centerStatusOf, teamRoleOf, toolMethodOf, type CenterStatus, type TeamRole } from "./kinds";
import type { CenterDto, CenterValues, ExercisesValues, TeamValues } from "./schema";

registerTableLabels({
  assessment_centers: "کانون‌های ارزیابی",
  assessment_center_assessors: "تیم ارزیابان کانون",
  assessment_center_exercises: "تمرین‌های کانون",
  assessment_exercise_competencies: "شایستگی‌های تمرین",
});

const include = {
  entryPath: { select: { id: true, name: true } },
  team: {
    orderBy: { sortOrder: "asc" },
    include: {
      assessor: {
        select: { id: true, firstName: true, lastName: true, organization: true, isExternal: true },
      },
    },
  },
  exercises: {
    orderBy: { sortOrder: "asc" },
    include: {
      tool: { select: { id: true, name: true, method: true } },
      competencies: { select: { competency: { select: { id: true, name: true, sortOrder: true } } } },
    },
  },
  candidates: { select: { status: true } },
  reviews: { select: { scores: { select: { score: true, criterion: { select: { maxScore: true } } } } } },
} as const;
type Row = Prisma.AssessmentCenterGetPayload<{ include: typeof include }>;

const ORDER: Prisma.AssessmentCenterOrderByWithRelationInput[] = [
  { startDate: { sort: "desc", nulls: "first" } },
  { code: "asc" },
];

function toDto(r: Row): CenterDto {
  const byStatus: Record<string, number> = {};
  for (const c of r.candidates) byStatus[c.status] = (byStatus[c.status] ?? 0) + 1;
  return {
    id: r.id,
    code: r.code,
    title: r.title,
    entryPath: r.entryPath,
    executor: r.executor,
    venue: r.venue,
    startDate: isoDate(r.startDate),
    endDate: isoDate(r.endDate),
    status: centerStatusOf(r.status).value as CenterStatus,
    statusLabel: centerStatusOf(r.status).label,
    cancelReason: r.cancelReason,
    centerWeight: r.centerWeight,
    psychologyWeight: r.psychologyWeight,
    description: r.description,
    team: r.team.map((t) => ({
      assessorId: t.assessor.id,
      fullName: fullName(t.assessor),
      organization: t.assessor.organization,
      isExternal: t.assessor.isExternal,
      role: teamRoleOf(t.role).value as TeamRole,
      roleLabel: teamRoleOf(t.role).label,
    })),
    exercises: r.exercises.map((e) => ({
      id: e.id,
      toolId: e.tool.id,
      toolName: e.tool.name,
      methodLabel: toolMethodOf(e.tool.method).label,
      sessionDate: isoDate(e.sessionDate),
      note: e.note,
      competencies: e.competencies
        .map((c) => c.competency)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "fa"))
        .map(({ id, name }) => ({ id, name })),
    })),
    candidates: { total: r.candidates.length, byStatus },
    quality: centerQualityOf(
      r.reviews.map((rv) => rv.scores.map((s) => ({ score: s.score, maxScore: s.criterion.maxScore }))),
    ),
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

export async function getCenterDto(id: string) {
  const r = await db.assessmentCenter.findUnique({ where: { id }, include });
  return r ? toDto(r) : null;
}

const toData = (d: CenterValues) => ({
  code: normalizeTitle(d.code),
  title: normalizeTitle(d.title),
  entryPathId: d.entryPathId,
  executor: d.executor ? normalizeTitle(d.executor) : null,
  venue: d.venue?.trim() || null,
  startDate: d.startDate,
  endDate: d.endDate,
  status: d.status,
  cancelReason: d.status === "cancelled" ? d.cancelReason?.trim() || null : null,
  centerWeight: d.centerWeight,
  psychologyWeight: d.psychologyWeight,
  description: d.description?.trim() || null,
});

async function validate(d: ReturnType<typeof toData>, exceptId?: string) {
  const others = await db.assessmentCenter.findMany({
    where: exceptId ? { id: { not: exceptId } } : {},
    select: { code: true },
  });
  assertDistinctName(
    others.map((o) => o.code),
    d.code,
    `کد «${d.code}» برای کانون دیگری ثبت شده است`,
    "code",
  );
  const path = await db.assignmentEntryPath.findUnique({
    where: { id: d.entryPathId },
    select: { kind: true },
  });
  if (!path || !kindsFor("assessment").includes(path.kind as never)) {
    throw badRequest("نحوه‌ی ورود معتبر نیست", {
      entryPathId: "فقط نحوه‌های ورودی که به کانون ارزیابی می‌رسند",
    });
  }
}

export const centerService: CrudService<CenterValues, CenterValues, CenterDto> = {
  /** `?status=` and `?entryPathId=` filter. */
  async list(_user, query) {
    const status = query.get("status");
    const entryPathId = query.get("entryPathId");
    const rows = await db.assessmentCenter.findMany({
      where: { ...(status ? { status } : {}), ...(entryPathId ? { entryPathId } : {}) },
      include,
      orderBy: ORDER,
    });
    return rows.map(toDto);
  },

  async get(_user, id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    return getCenterDto(id);
  },

  async create(_user, values) {
    const data = toData(values);
    await validate(data);
    const r = await db.assessmentCenter.create({ data });
    return (await getCenterDto(r.id))!;
  },

  async update(_user, id, values) {
    if (!(await db.assessmentCenter.findUnique({ where: { id }, select: { id: true } }))) throw notFound();
    const data = toData(values);
    await validate(data, id);
    await db.assessmentCenter.update({ where: { id }, data });
    return (await getCenterDto(id))!;
  },

  async remove(_user, id) {
    // Candidates reference the centre with Restrict: a centre with people is cancelled, not deleted.
    const n = await db.assessmentCandidate.count({ where: { centerId: id } });
    if (n) {
      throw conflict(
        `${toPersianDigits(n)} شرکت‌کننده در این کانون ثبت شده است؛ به‌جای حذف، وضعیت کانون را «لغوشده» کنید`,
      );
    }
    await db.assessmentCenter.delete({ where: { id } });
  },
};

async function centerOr404(id: string) {
  const c = await db.assessmentCenter.findUnique({ where: { id }, select: { id: true } });
  if (!c) throw notFound();
}

/**
 * Replaces the team (D-807). Assessors must exist and be active unless already on the team; an
 * assessor assigned to candidates of this centre cannot be removed until unassigned.
 */
export async function saveTeam(centerId: string, v: TeamValues) {
  await centerOr404(centerId);
  const ids = v.members.map((m) => m.assessorId);
  const [current, found] = await Promise.all([
    db.assessmentCenterAssessor.findMany({ where: { centerId }, select: { assessorId: true } }),
    db.assessor.findMany({ where: { id: { in: ids } }, select: { id: true, isActive: true } }),
  ]);
  const kept = new Set(current.map((c) => c.assessorId));
  v.members.forEach((m, i) => {
    const a = found.find((f) => f.id === m.assessorId);
    if (!a || (!a.isActive && !kept.has(a.id))) {
      throw badRequest("ارزیاب انتخاب‌شده معتبر یا فعال نیست", {
        [`members.${i}.assessorId`]: "ارزیاب معتبر یا فعال نیست",
      });
    }
  });
  const removed = [...kept].filter((id) => !ids.includes(id));
  if (removed.length) {
    const busy = await db.assessmentCandidateAssessor.findMany({
      where: { assessorId: { in: removed }, candidate: { centerId } },
      select: { assessor: { select: { firstName: true, lastName: true } } },
      distinct: ["assessorId"],
    });
    if (busy.length) {
      throw conflict(
        `${busy.map((b) => fullName(b.assessor)).join("، ")} به شرکت‌کنندگان این کانون تخصیص داده شده‌اند؛ ابتدا تخصیص را بردارید`,
      );
    }
  }
  await db.$transaction([
    db.assessmentCenterAssessor.deleteMany({ where: { centerId } }),
    db.assessmentCenterAssessor.createMany({
      data: v.members.map((m, i) => ({ centerId, assessorId: m.assessorId, role: m.role, sortOrder: i + 1 })),
    }),
  ]);
  return (await getCenterDto(centerId))!;
}

/**
 * Syncs the exercises by tool (D-807): kept tools keep their row id (later ratings point at it),
 * new ones are added and missing ones removed.
 */
export async function saveExercises(centerId: string, v: ExercisesValues) {
  await centerOr404(centerId);
  const toolIds = v.exercises.map((e) => e.toolId);
  const compIds = [...new Set(v.exercises.flatMap((e) => e.competencyIds))];
  const [current, tools, comps] = await Promise.all([
    db.assessmentCenterExercise.findMany({ where: { centerId }, select: { id: true, toolId: true } }),
    db.assessmentTool.findMany({ where: { id: { in: toolIds } }, select: { id: true, isActive: true } }),
    db.competency.count({ where: { id: { in: compIds } } }),
  ]);
  v.exercises.forEach((e, i) => {
    const t = tools.find((x) => x.id === e.toolId);
    if (!t || (!t.isActive && !current.some((c) => c.toolId === t.id))) {
      throw badRequest("ابزار انتخاب‌شده معتبر یا فعال نیست", {
        [`exercises.${i}.toolId`]: "ابزار معتبر یا فعال نیست",
      });
    }
  });
  if (comps !== compIds.length) throw badRequest("شایستگی انتخاب‌شده معتبر نیست");
  const removed = current.filter((c) => !toolIds.includes(c.toolId)).map((c) => c.id);
  const rated = await db.assessmentRating.count({ where: { exerciseId: { in: removed } } });
  if (rated) {
    throw conflict(
      `برای تمرینی که حذف شده ${toPersianDigits(rated)} نمره ثبت شده است؛ تمرین‌های نمره‌دار حذف نمی‌شوند`,
    );
  }
  await db.$transaction(async (tx) => {
    await tx.assessmentCenterExercise.deleteMany({ where: { centerId, toolId: { notIn: toolIds } } });
    for (const [i, e] of v.exercises.entries()) {
      const data = { sessionDate: e.sessionDate, note: e.note?.trim() || null, sortOrder: i + 1 };
      const competencies = {
        create: [...new Set(e.competencyIds)].map((competencyId) => ({ competencyId })),
      };
      await tx.assessmentCenterExercise.upsert({
        where: { centerId_toolId: { centerId, toolId: e.toolId } },
        create: { centerId, toolId: e.toolId, ...data, competencies },
        update: { ...data, competencies: { deleteMany: {}, ...competencies } },
      });
    }
  });
  return (await getCenterDto(centerId))!;
}
