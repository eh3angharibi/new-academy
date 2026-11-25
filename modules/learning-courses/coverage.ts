import "server-only";
import { db } from "@/lib/db";
import { pickModel } from "@/modules/competency-models/rules";
import { MANAGEMENT_LEVELS } from "@/modules/job-titles/levels";
import type { CourseCoverageRow } from "./schema";

/** An active course with its audience and target competencies. */
type CourseScope = { familyIds: string[]; levels: number[]; competencyIds: Set<string> };

const fits = (c: CourseScope, familyId: string, level: number) =>
  (!c.familyIds.length || c.familyIds.includes(familyId)) && (!c.levels.length || c.levels.includes(level));

/**
 * Learning pattern of each job family × level (DOMAIN 6-1): the scored competencies of the general
 * approved competency model for that seat, and which of them no active course (whose audience
 * includes the seat) develops. Empty cells point at gaps in the catalogue.
 */
export async function courseCoverage(): Promise<CourseCoverageRow[]> {
  const [families, models, courses] = await Promise.all([
    db.jobFamily.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.competencyModel.findMany({
      where: { status: "approved", entryPathId: null },
      select: {
        id: true,
        name: true,
        familyId: true,
        levels: true,
        entryPathId: true,
        items: {
          where: { competency: { scoring: "scored" } },
          select: { competency: { select: { id: true, name: true } } },
        },
      },
    }),
    db.learningCourse.findMany({
      where: { isActive: true },
      select: {
        levels: true,
        families: { select: { jobFamilyId: true } },
        competencies: { select: { competencyId: true } },
      },
    }),
  ]);
  const scopes: CourseScope[] = courses.map((c) => ({
    familyIds: c.families.map((f) => f.jobFamilyId),
    levels: c.levels,
    competencyIds: new Set(c.competencies.map((x) => x.competencyId)),
  }));
  return families.map((f) => ({
    familyId: f.id,
    familyName: f.name,
    cells: MANAGEMENT_LEVELS.map(({ value: level }) => {
      const m = pickModel(models, { familyId: f.id, level, entryPathId: null });
      if (!m) return { level, model: null, total: 0, uncovered: [], courses: 0 };
      const ids = m.items.map((i) => i.competency.id);
      const open = scopes.filter((c) => fits(c, f.id, level));
      return {
        level,
        model: { id: m.id, name: m.name },
        total: ids.length,
        uncovered: m.items
          .filter((i) => !open.some((c) => c.competencyIds.has(i.competency.id)))
          .map((i) => i.competency.name),
        courses: open.filter((c) => ids.some((id) => c.competencyIds.has(id))).length,
      };
    }),
  }));
}

/** Active scored competencies that no active course targets. */
export async function competenciesWithoutCourse(): Promise<{ id: string; name: string; category: string }[]> {
  return db.competency.findMany({
    where: {
      isActive: true,
      scoring: "scored",
      courseLinks: { none: { course: { isActive: true } } },
    },
    select: { id: true, name: true, category: true },
    orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
  });
}
