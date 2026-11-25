import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { isoDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle, round } from "@/lib/normalize";
import { learningTypeOf, type LearningType } from "@/modules/learning-courses/kinds";
import { DROPPED, runStatusOf, type EnrollmentStatus } from "@/modules/learning-runs/kinds";
import { activePathScopes } from "@/modules/learning-paths/service";
import {
  DEFAULT_RUN_SIZE,
  PRIORITIES,
  originOf,
  planStatusOf,
  priorityOf,
  quarterLabel,
  type Origin,
  type PlanStatus,
  type Priority,
} from "./kinds";
import { learningPopulation, passedCourses } from "./population";
import { pathCovers, runsFor } from "./rules";
import type { ItemActual, PlanDto, PlanItemDto, PlanItemValues, PlanValues } from "./schema";

registerTableLabels({
  learning_plans: "برنامه‌های سالانه‌ی آموزش",
  learning_plan_targets: "هدف‌های هلدینگ در برنامه",
  learning_plan_items: "ردیف‌های برنامه‌ی آموزش",
});

const num = (d: { toNumber(): number } | null) => (d === null ? null : d.toNumber());

const planInclude = {
  targets: { include: { orgUnit: { select: { name: true } } } },
  items: { select: { plannedRuns: true, plannedParticipants: true, plannedBudget: true } },
} as const;
type PlanRow = Prisma.LearningPlanGetPayload<{ include: typeof planInclude }>;

function toPlanDto(r: PlanRow): PlanDto {
  return {
    id: r.id,
    year: r.year,
    title: r.title,
    status: planStatusOf(r.status).value as PlanStatus,
    statusLabel: planStatusOf(r.status).label,
    approvedAt: isoDate(r.approvedAt),
    approvalRef: r.approvalRef,
    targetHoursPerPerson: Number(r.targetHoursPerPerson),
    targetParticipationPercent: r.targetParticipationPercent,
    budget: num(r.budget),
    description: r.description,
    targets: r.targets
      .map((t) => ({
        orgUnitId: t.orgUnitId,
        name: t.orgUnit.name,
        targetHoursPerPerson: Number(t.targetHoursPerPerson),
        targetParticipationPercent: t.targetParticipationPercent,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "fa")),
    totals: {
      items: r.items.length,
      plannedRuns: r.items.reduce((a, i) => a + i.plannedRuns, 0),
      plannedParticipants: r.items.reduce((a, i) => a + i.plannedParticipants, 0),
      plannedBudget: r.items.reduce((a, i) => a + (num(i.plannedBudget) ?? 0), 0),
    },
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

export async function getPlanDto(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await db.learningPlan.findUnique({ where: { id }, include: planInclude });
  return r ? toPlanDto(r) : null;
}

export async function planOfYear(year: number) {
  const r = await db.learningPlan.findUnique({ where: { year }, include: planInclude });
  return r ? toPlanDto(r) : null;
}

const toPlanData = (d: PlanValues) => ({
  year: d.year,
  title: normalizeTitle(d.title),
  status: d.status,
  approvedAt: d.status === "draft" ? null : d.approvedAt,
  approvalRef: d.status === "draft" ? null : d.approvalRef?.trim() || null,
  targetHoursPerPerson: round(d.targetHoursPerPerson, 1),
  targetParticipationPercent: d.targetParticipationPercent,
  budget: d.budget,
  description: d.description?.trim() || null,
});

async function validatePlan(d: PlanValues, exceptId?: string) {
  const dup = await db.learningPlan.findFirst({
    where: { year: d.year, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { id: true },
  });
  if (dup) throw conflict(`برنامه‌ی سال ${d.year} قبلاً ثبت شده است`, { year: "تکراری" });
  const ids = d.targets.map((t) => t.orgUnitId);
  if (
    ids.length &&
    (await db.orgUnit.count({ where: { id: { in: ids }, kind: "holding" } })) !== ids.length
  ) {
    throw badRequest("هدف اختصاصی فقط برای هلدینگ‌ها تعریف می‌شود", { targets: "واحد نامعتبر" });
  }
}

const targetRows = (d: PlanValues) =>
  d.targets.map((t) => ({
    orgUnitId: t.orgUnitId,
    targetHoursPerPerson: round(t.targetHoursPerPerson, 1),
    targetParticipationPercent: t.targetParticipationPercent,
  }));

export const planService: CrudService<PlanValues, PlanValues, PlanDto> = {
  async list() {
    const rows = await db.learningPlan.findMany({ include: planInclude, orderBy: { year: "desc" } });
    return rows.map(toPlanDto);
  },
  get: (_user, id) => getPlanDto(id),
  async create(_user, values) {
    await validatePlan(values);
    const r = await db.learningPlan.create({
      data: { ...toPlanData(values), targets: { create: targetRows(values) } },
    });
    return (await getPlanDto(r.id))!;
  },
  async update(_user, id, values) {
    if (!(await db.learningPlan.findUnique({ where: { id }, select: { id: true } }))) throw notFound();
    await validatePlan(values, id);
    await db.$transaction([
      db.learningPlanTarget.deleteMany({ where: { planId: id } }),
      db.learningPlan.update({
        where: { id },
        data: { ...toPlanData(values), targets: { create: targetRows(values) } },
      }),
    ]);
    return (await getPlanDto(id))!;
  },
  async remove(_user, id) {
    const runs = await db.learningRun.count({ where: { planItem: { planId: id } } });
    if (runs) throw conflict("به ردیف‌های این برنامه اجرای دوره وصل است؛ برنامه را «بسته» کنید");
    await db.learningPlan.delete({ where: { id } });
  },
};

// ─────────────── plan items ───────────────

const itemInclude = {
  course: { select: { id: true, title: true, code: true, learningType: true, durationHours: true } },
  runs: {
    select: {
      id: true,
      title: true,
      status: true,
      startDate: true,
      cost: true,
      enrollments: { select: { status: true, earnedHours: true } },
    },
    orderBy: { startDate: "asc" },
  },
} as const;
type ItemRow = Prisma.LearningPlanItemGetPayload<{ include: typeof itemInclude }>;

/** Plan-vs-actual numbers of a set of runs (cancelled runs do not count). */
export function runActuals(runs: ItemRow["runs"]): ItemActual {
  const live = runs.filter((r) => r.status !== "cancelled");
  const enr = live.flatMap((r) => r.enrollments);
  return {
    runs: live.length,
    finishedRuns: live.filter((r) => r.status === "finished").length,
    participants: enr.filter((e) => !DROPPED.includes(e.status as EnrollmentStatus)).length,
    passed: enr.filter((e) => e.status === "passed").length,
    hours: round(
      enr.reduce((a, e) => a + (num(e.earnedHours) ?? 0), 0),
      1,
    ),
    cost: live.reduce((a, r) => a + (num(r.cost) ?? 0), 0),
  };
}

function toItemDto(r: ItemRow): PlanItemDto {
  return {
    id: r.id,
    planId: r.planId,
    course: {
      id: r.course.id,
      title: r.course.title,
      code: r.course.code,
      learningType: learningTypeOf(r.course.learningType).value as LearningType,
      hours: Number(r.course.durationHours),
    },
    quarter: r.quarter,
    quarterLabel: quarterLabel(r.quarter),
    plannedRuns: r.plannedRuns,
    plannedParticipants: r.plannedParticipants,
    plannedBudget: num(r.plannedBudget),
    priority: priorityOf(r.priority).value as Priority,
    priorityLabel: priorityOf(r.priority).label,
    origin: originOf(r.origin).value as Origin,
    originLabel: originOf(r.origin).label,
    note: r.note,
    actual: runActuals(r.runs),
    runs: r.runs.map((x) => ({
      id: x.id,
      title: x.title,
      statusLabel: runStatusOf(x.status).label,
      startDate: isoDate(x.startDate),
    })),
  };
}

export async function listPlanItems(planId: string): Promise<PlanItemDto[]> {
  const rows = await db.learningPlanItem.findMany({
    where: { planId },
    include: itemInclude,
    orderBy: [{ quarter: { sort: "asc", nulls: "last" } }, { course: { title: "asc" } }],
  });
  const rank = (p: string) => PRIORITIES.findIndex((x) => x.value === p);
  // Stable: within a quarter, high priority first.
  return rows
    .map((r, i) => ({ r, i }))
    .sort(
      (a, b) =>
        (a.r.quarter ?? 9) - (b.r.quarter ?? 9) || rank(a.r.priority) - rank(b.r.priority) || a.i - b.i,
    )
    .map(({ r }) => toItemDto(r));
}

export async function getPlanItem(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await db.learningPlanItem.findUnique({ where: { id }, include: itemInclude });
  return r ? toItemDto(r) : null;
}

async function assertPlanOpen(planId: string) {
  const p = await db.learningPlan.findUnique({ where: { id: planId }, select: { status: true } });
  if (!p) throw badRequest("برنامه معتبر نیست", { planId: "نامعتبر" });
  if (p.status === "closed") throw conflict("برنامه‌ی بسته‌شده تغییر نمی‌کند");
}

async function validateItem(d: PlanItemValues, exceptId?: string) {
  await assertPlanOpen(d.planId);
  const course = await db.learningCourse.findUnique({ where: { id: d.courseId }, select: { id: true } });
  if (!course) throw badRequest("دوره معتبر نیست", { courseId: "نامعتبر" });
  const dup = await db.learningPlanItem.findFirst({
    where: {
      planId: d.planId,
      courseId: d.courseId,
      quarter: d.quarter,
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    select: { id: true },
  });
  if (dup)
    throw conflict("این دوره برای همین فصل در برنامه هست؛ تعداد اجرا یا نفر همان ردیف را تغییر دهید", {
      courseId: "تکراری",
    });
}

const itemData = (d: PlanItemValues) => ({
  courseId: d.courseId,
  quarter: d.quarter,
  plannedRuns: d.plannedRuns,
  plannedParticipants: d.plannedParticipants,
  plannedBudget: d.plannedBudget,
  priority: d.priority,
  origin: d.origin,
  note: d.note?.trim() || null,
});

export const planItemService: CrudService<PlanItemValues, PlanItemValues, PlanItemDto> = {
  async list(_user, query) {
    const planId = query.get("planId");
    if (!planId) throw badRequest("برنامه را مشخص کنید");
    return listPlanItems(planId);
  },
  get: (_user, id) => getPlanItem(id),
  async create(_user, values) {
    await validateItem(values);
    const r = await db.learningPlanItem.create({ data: { planId: values.planId, ...itemData(values) } });
    return (await getPlanItem(r.id))!;
  },
  async update(_user, id, values) {
    const cur = await db.learningPlanItem.findUnique({ where: { id }, select: { planId: true } });
    if (!cur) throw notFound();
    if (cur.planId !== values.planId) throw badRequest("برنامه‌ی ردیف قابل تغییر نیست");
    await validateItem(values, id);
    await db.learningPlanItem.update({ where: { id }, data: itemData(values) });
    return (await getPlanItem(id))!;
  },
  async remove(_user, id) {
    const cur = await db.learningPlanItem.findUnique({ where: { id }, select: { planId: true } });
    if (!cur) throw notFound();
    await assertPlanOpen(cur.planId);
    // Linked runs keep existing and become «خارج از برنامه» (onDelete: SetNull).
    await db.learningPlanItem.delete({ where: { id } });
  },
};

/**
 * Draft rows from learning-path demand (D-910): for each required course of an active path, the
 * people in scope who have not passed it. Courses already in the plan are skipped.
 */
export async function generateFromPaths(planId: string) {
  await assertPlanOpen(planId);
  const [paths, population, existing] = await Promise.all([
    activePathScopes(),
    learningPopulation(),
    db.learningPlanItem.findMany({ where: { planId }, select: { courseId: true } }),
  ]);
  const passed = await passedCourses(population.map((p) => p.id));
  const demand = new Map<string, Set<string>>();
  for (const path of paths) {
    const people = population.filter((p) => pathCovers(path, p.seat));
    for (const step of path.steps.filter((s) => s.isRequired)) {
      for (const p of people) {
        if (passed.get(p.id)?.has(step.courseId)) continue;
        if (!demand.has(step.courseId)) demand.set(step.courseId, new Set());
        demand.get(step.courseId)!.add(p.id);
      }
    }
  }
  const have = new Set(existing.map((e) => e.courseId));
  const rows = [...demand]
    .filter(([courseId, people]) => !have.has(courseId) && people.size > 0)
    .map(([courseId, people]) => ({
      planId,
      courseId,
      quarter: null,
      plannedRuns: runsFor(people.size, DEFAULT_RUN_SIZE),
      plannedParticipants: people.size,
      origin: "path",
      note: `تقاضای مسیرهای یادگیری: ${people.size} نفر`,
    }));
  if (rows.length) await db.learningPlanItem.createMany({ data: rows });
  return { added: rows.length, skipped: [...demand.keys()].filter((c) => have.has(c)).length };
}

/** Plan rows for the run form: open plans' rows of the course (+ the run's current row). */
export async function planItemOptions(courseId?: string, keepId?: string | null) {
  const rows = await db.learningPlanItem.findMany({
    where: {
      OR: [
        { plan: { status: { not: "closed" } }, ...(courseId ? { courseId } : {}) },
        ...(keepId ? [{ id: keepId }] : []),
      ],
    },
    select: { id: true, courseId: true, quarter: true, plannedRuns: true, plan: { select: { year: true } } },
    orderBy: [{ plan: { year: "desc" } }, { quarter: "asc" }],
  });
  return rows.map((r) => ({
    value: r.id,
    courseId: r.courseId,
    label: `برنامه‌ی ${r.plan.year} — ${quarterLabel(r.quarter)} (${r.plannedRuns} اجرا)`,
  }));
}
