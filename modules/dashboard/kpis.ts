import "server-only";
import { addDays, jalaliToDate, todayDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { cachedLearningOverview } from "./learning";
import { POPULATION_STATUSES } from "@/modules/learning-plans/population";
import { OPEN_NEED_STATUSES } from "@/modules/succession/kinds";
import type { MeterValue } from "@/components/charts/tiles";

/** Which KPI groups the viewer may see (each needs its module's permission). */
export type KpiScope = {
  people: boolean;
  posts: boolean;
  assessment: boolean;
  learning: boolean;
  organizing: boolean;
};

export type DashboardKpis = {
  people?: { active: number; total: number };
  posts?: { capacity: number; filled: number; percent: number | null; vacantTargets: number };
  assessment?: { finalized: number; activeCenters: number };
  learning?: { perPerson: MeterValue; manHours: number };
  certificates?: { valid: number; expiringSoon: number };
  succession?: { open: number; withCandidates: number };
};

/** Days ahead that count as «رو به انقضا». */
export const EXPIRING_DAYS = 90;

/** Gregorian bounds of a Jalali year: [1 Farvardin, next 1 Farvardin). */
export function jalaliYearBounds(year: number): { from: Date; to: Date } {
  return { from: jalaliToDate({ jy: year, jm: 1, jd: 1 }), to: jalaliToDate({ jy: year + 1, jm: 1, jd: 1 }) };
}

async function peopleKpi() {
  const [active, total] = await Promise.all([
    db.personProfile.count({ where: { isActive: true, employmentStatus: { in: POPULATION_STATUSES } } }),
    db.personProfile.count({ where: { isActive: true } }),
  ]);
  return { active, total };
}

/** Seats filled on active posts; a post never counts more people than its capacity. */
async function postsKpi() {
  const today = todayDate();
  const [posts, seats] = await Promise.all([
    db.workPost.findMany({ where: { isActive: true }, select: { id: true, capacity: true, isTarget: true } }),
    db.personJobAssignment.groupBy({
      by: ["workPostId"],
      where: { effectiveFrom: { lte: today }, OR: [{ effectiveTo: null }, { effectiveTo: { gte: today } }] },
      _count: { _all: true },
    }),
  ]);
  const taken = new Map(seats.map((s) => [s.workPostId, s._count._all]));
  let capacity = 0;
  let filled = 0;
  let vacantTargets = 0;
  for (const p of posts) {
    const n = Math.min(p.capacity, taken.get(p.id) ?? 0);
    capacity += p.capacity;
    filled += n;
    if (p.isTarget && n < p.capacity) vacantTargets++;
  }
  return {
    capacity,
    filled,
    percent: capacity ? Math.round((filled / capacity) * 100) : null,
    vacantTargets,
  };
}

async function assessmentKpi(year: number) {
  const { from, to } = jalaliYearBounds(year);
  const [finalized, activeCenters] = await Promise.all([
    db.assessmentCandidate.count({ where: { finalizedAt: { gte: from, lt: to } } }),
    db.assessmentCenter.count({ where: { status: { in: ["planned", "running", "integration"] } } }),
  ]);
  return { finalized, activeCenters };
}

async function learningKpi(year: number) {
  const o = await cachedLearningOverview(year);
  return { perPerson: o.perPerson, manHours: o.manHours.actual };
}

async function certificatesKpi() {
  const today = todayDate();
  const soon = addDays(today, EXPIRING_DAYS);
  const valid = { status: "valid", OR: [{ expiresAt: null }, { expiresAt: { gte: today } }] };
  const [count, expiringSoon] = await Promise.all([
    db.professionalCertificate.count({ where: valid }),
    db.professionalCertificate.count({ where: { status: "valid", expiresAt: { gte: today, lte: soon } } }),
  ]);
  return { valid: count, expiringSoon };
}

async function successionKpi() {
  const where = { status: { in: [...OPEN_NEED_STATUSES] } };
  const [open, withCandidates] = await Promise.all([
    db.successionNeed.count({ where }),
    db.successionNeed.count({ where: { ...where, candidates: { some: {} } } }),
  ]);
  return { open, withCandidates };
}

/** The headline row of the main dashboard; only the groups in `scope` are queried (D-1103). */
export async function dashboardKpis(scope: KpiScope, year: number): Promise<DashboardKpis> {
  const skip = Promise.resolve(undefined);
  const [people, posts, assessment, learning, certificates, succession] = await Promise.all([
    scope.people ? peopleKpi() : skip,
    scope.posts ? postsKpi() : skip,
    scope.assessment ? assessmentKpi(year) : skip,
    scope.learning ? learningKpi(year) : skip,
    scope.organizing ? certificatesKpi() : skip,
    scope.organizing ? successionKpi() : skip,
  ]);
  return { people, posts, assessment, learning, certificates, succession };
}
