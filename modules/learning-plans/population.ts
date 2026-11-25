import "server-only";
import { db } from "@/lib/db";
import { fullName } from "@/lib/utils";
import { currentSeats } from "@/modules/assignments/service";
import { managementLevelLabel } from "@/modules/job-titles/levels";
import { topHoldings } from "@/modules/org-units/service";

/** Employment statuses that count in the learning population (D-912). */
export const POPULATION_STATUSES = ["employed", "on_leave"];

export type PopulationPerson = {
  id: string;
  fullName: string;
  nationalId: string | null;
  /** Current primary seat; undefined when the person has none. */
  seat?: { familyId: string; level: number; levelLabel: string; jobTitleName: string; orgUnitId: string };
  holding: { id: string; name: string } | null;
};

/** The learning population: active profiles that are employed or on leave, with seat and holding. */
export async function learningPopulation(): Promise<PopulationPerson[]> {
  const [people, seats, holdings] = await Promise.all([
    db.personProfile.findMany({
      where: { isActive: true, employmentStatus: { in: POPULATION_STATUSES } },
      select: { id: true, firstName: true, lastName: true, nationalId: true },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
    currentSeats(),
    topHoldings(),
  ]);
  return people.map((p) => {
    const s = seats.get(p.id);
    return {
      id: p.id,
      fullName: fullName(p),
      nationalId: p.nationalId,
      seat: s && {
        familyId: s.familyId,
        level: s.level,
        levelLabel: managementLevelLabel(s.level),
        jobTitleName: s.jobTitleName,
        orgUnitId: s.orgUnitId,
      },
      holding: s ? (holdings.get(s.orgUnitId) ?? null) : null,
    };
  });
}

/** Courses each person has passed (any year). */
export async function passedCourses(personIds?: string[]): Promise<Map<string, Set<string>>> {
  const rows = await db.learningEnrollment.findMany({
    where: { status: "passed", ...(personIds ? { personId: { in: personIds } } : {}) },
    select: { personId: true, run: { select: { courseId: true } } },
  });
  const out = new Map<string, Set<string>>();
  for (const r of rows) {
    if (!out.has(r.personId)) out.set(r.personId, new Set());
    out.get(r.personId)!.add(r.run.courseId);
  }
  return out;
}
