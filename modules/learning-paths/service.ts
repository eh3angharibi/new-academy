import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { badRequest, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle, round } from "@/lib/normalize";
import { assertDistinctName } from "@/lib/unique";
import { managementLevelLabel } from "@/modules/job-titles/levels";
import { learningPopulation, passedCourses } from "@/modules/learning-plans/population";
import { missingPrerequisites, pathCovers, pathProgress } from "@/modules/learning-plans/rules";
import type { PathDto, PathPersonRow, PathValues } from "./schema";

registerTableLabels({ learning_paths: "مسیرهای یادگیری", learning_path_steps: "گام‌های مسیر یادگیری" });

const include = {
  family: { select: { id: true, name: true } },
  steps: {
    include: {
      course: { select: { id: true, title: true, code: true, durationHours: true, isActive: true } },
    },
    orderBy: [{ stage: "asc" }, { isRequired: "desc" }] as Prisma.LearningPathStepOrderByWithRelationInput[],
  },
} as const;
type Row = Prisma.LearningPathGetPayload<{ include: typeof include }>;

function toDto(r: Row): PathDto {
  const steps = r.steps.map((s) => ({
    courseId: s.courseId,
    title: s.course.title,
    code: s.course.code,
    hours: Number(s.course.durationHours),
    stage: s.stage,
    isRequired: s.isRequired,
    note: s.note,
    courseActive: s.course.isActive,
  }));
  return {
    id: r.id,
    name: r.name,
    family: r.family,
    levels: r.levels,
    levelLabels: r.levels.map(managementLevelLabel),
    description: r.description,
    steps,
    stages: [...new Set(steps.map((s) => s.stage))].sort((a, b) => a - b),
    requiredHours: round(
      steps.filter((s) => s.isRequired).reduce((a, s) => a + s.hours, 0),
      1,
    ),
    sortOrder: r.sortOrder,
    isActive: r.isActive,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

export async function getPathDto(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await db.learningPath.findUnique({ where: { id }, include });
  return r ? toDto(r) : null;
}

const toData = (d: PathValues) => ({
  name: normalizeTitle(d.name),
  familyId: d.familyId,
  levels: [...new Set(d.levels)].sort(),
  description: d.description?.trim() || null,
  sortOrder: d.sortOrder,
  isActive: d.isActive,
});

/** Stages are renumbered 1..n in order so gaps (1, 3, 7) never confuse prerequisites. */
function stepRows(d: PathValues) {
  const order = [...new Set(d.steps.map((s) => s.stage))].sort((a, b) => a - b);
  return d.steps.map((s) => ({
    courseId: s.courseId,
    stage: order.indexOf(s.stage) + 1,
    isRequired: s.isRequired,
    note: s.note?.trim() || null,
  }));
}

async function validate(d: PathValues, name: string, current?: { id: string; courseIds: string[] }) {
  const others = await db.learningPath.findMany({
    where: current ? { id: { not: current.id } } : {},
    select: { name: true },
  });
  assertDistinctName(
    others.map((o) => o.name),
    name,
    `مسیر «${name}» قبلاً ثبت شده است`,
  );
  if (d.familyId && !(await db.jobFamily.findUnique({ where: { id: d.familyId }, select: { id: true } }))) {
    throw badRequest("گروه شغلی معتبر نیست", { familyId: "گزینه‌ی نامعتبر" });
  }
  const keep = new Set(current?.courseIds ?? []);
  const courses = new Map(
    (
      await db.learningCourse.findMany({
        where: { id: { in: d.steps.map((s) => s.courseId) } },
        select: { id: true, isActive: true },
      })
    ).map((c) => [c.id, c.isActive]),
  );
  d.steps.forEach((s, i) => {
    const active = courses.get(s.courseId);
    if (active === undefined || (!active && !keep.has(s.courseId))) {
      throw badRequest("دوره‌ی انتخاب‌شده معتبر یا فعال نیست", {
        [`steps.${i}.courseId`]: "دوره‌ی فعالی انتخاب کنید",
      });
    }
  });
}

export const pathService: CrudService<PathValues, PathValues, PathDto> = {
  async list() {
    const rows = await db.learningPath.findMany({
      include,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
    return rows.map(toDto);
  },
  get: (_user, id) => getPathDto(id),
  async create(_user, values) {
    const data = toData(values);
    await validate(values, data.name);
    const r = await db.learningPath.create({ data: { ...data, steps: { create: stepRows(values) } } });
    return (await getPathDto(r.id))!;
  },
  async update(_user, id, values) {
    const cur = await db.learningPath.findUnique({
      where: { id },
      select: { steps: { select: { courseId: true } } },
    });
    if (!cur) throw notFound();
    const data = toData(values);
    await validate(values, data.name, { id, courseIds: cur.steps.map((s) => s.courseId) });
    await db.$transaction([
      db.learningPathStep.deleteMany({ where: { pathId: id } }),
      db.learningPath.update({ where: { id }, data: { ...data, steps: { create: stepRows(values) } } }),
    ]);
    return (await getPathDto(id))!;
  },
  async remove(_user, id) {
    await db.learningPath.delete({ where: { id } });
  },
};

/** Everyone in the learning population whose current seat the path covers, with progress. */
export async function pathPeople(path: PathDto): Promise<PathPersonRow[]> {
  const population = await learningPopulation();
  const inScope = population.filter((p) =>
    pathCovers({ familyId: path.family?.id ?? null, levels: path.levels }, p.seat),
  );
  const passed = await passedCourses(inScope.map((p) => p.id));
  const titles = new Map(path.steps.map((s) => [s.courseId, s.title]));
  return inScope
    .map((p) => {
      const progress = pathProgress(path.steps, passed.get(p.id) ?? new Set());
      return {
        id: p.id,
        fullName: p.fullName,
        nationalId: p.nationalId,
        jobTitle: p.seat!.jobTitleName,
        levelLabel: p.seat!.levelLabel,
        holding: p.holding?.name ?? null,
        progress,
        next: progress.next.map((id) => titles.get(id) ?? "—"),
      };
    })
    .sort((a, b) => a.progress.percent - b.progress.percent || a.fullName.localeCompare(b.fullName, "fa"));
}

/** Active paths with their steps and scope, for demand and prerequisite checks. */
export async function activePathScopes() {
  const rows = await db.learningPath.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      familyId: true,
      levels: true,
      steps: { select: { courseId: true, stage: true, isRequired: true } },
    },
  });
  return rows;
}

/**
 * People (of `personIds`) about to take `courseId` without the earlier required courses of a
 * path that covers their seat → { personId: «مسیر: دوره، دوره» } (D-908: a warning, not a block).
 */
export async function prerequisiteWarnings(
  courseId: string,
  personIds: string[],
): Promise<Map<string, string>> {
  const paths = (await activePathScopes()).filter((p) => p.steps.some((s) => s.courseId === courseId));
  const out = new Map<string, string>();
  if (!paths.length || !personIds.length) return out;
  const [population, passed] = await Promise.all([learningPopulation(), passedCourses(personIds)]);
  const seats = new Map(population.map((p) => [p.id, p.seat]));
  const needed = new Set<string>();
  const raw = new Map<string, { path: string; ids: string[] }[]>();
  for (const id of personIds) {
    for (const p of paths) {
      if (!pathCovers(p, seats.get(id))) continue;
      const missing = missingPrerequisites(p.steps, courseId, passed.get(id) ?? new Set());
      if (!missing.length) continue;
      missing.forEach((m) => needed.add(m));
      raw.set(id, [...(raw.get(id) ?? []), { path: p.name, ids: missing }]);
    }
  }
  if (!raw.size) return out;
  const titles = new Map(
    (
      await db.learningCourse.findMany({
        where: { id: { in: [...needed] } },
        select: { id: true, title: true },
      })
    ).map((c) => [c.id, c.title]),
  );
  for (const [id, list] of raw) {
    out.set(
      id,
      list.map((l) => `${l.path}: ${l.ids.map((c) => titles.get(c) ?? "—").join("، ")}`).join(" · "),
    );
  }
  return out;
}

/** Courses for the path form (active + the path's own). */
export async function courseOptionsForPaths(keepIds: string[] = []) {
  const rows = await db.learningCourse.findMany({
    where: { OR: [{ isActive: true }, ...(keepIds.length ? [{ id: { in: keepIds } }] : [])] },
    select: { id: true, title: true, code: true, isActive: true, durationHours: true },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
  });
  return rows.map((c) => ({
    value: c.id,
    label: `${c.title}${c.code ? ` (${c.code})` : ""} — ${Number(c.durationHours)} ساعت${c.isActive ? "" : " (غیرفعال)"}`,
  }));
}
