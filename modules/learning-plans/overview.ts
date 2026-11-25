import "server-only";
import { dateToJalali } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { round } from "@/lib/normalize";
import { LEARNING_TYPES, learningTypeOf } from "@/modules/learning-courses/kinds";
import { DROPPED, type EnrollmentStatus } from "@/modules/learning-runs/kinds";
import { activePathScopes } from "@/modules/learning-paths/service";
import { QUARTERS, currentJalaliYear, jalaliYearQuarter } from "./kinds";
import { learningPopulation, passedCourses } from "./population";
import { achievement, pathCovers, pathProgress, targetTone, yearElapsed } from "./rules";
import type { PlanDto } from "./schema";
import { planOfYear } from "./service";

type Tone = ReturnType<typeof targetTone>;
export type Metric = { actual: number; target: number | null; percent: number | null; tone: Tone };

export type HoldingRow = {
  id: string;
  name: string;
  population: number;
  participants: number;
  participation: Metric;
  hours: number;
  perPerson: Metric;
};

export type Overview = {
  year: number;
  /** Share of the year that has passed (targets are judged pro rata). */
  elapsed: number;
  plan: PlanDto | null;
  population: { total: number; withSeat: number };
  manHours: Metric;
  perPerson: Metric;
  participation: Metric & { people: number };
  trained: number;
  runs: { planned: number; live: number; finished: number; cancelled: number; unplanned: number };
  items: Metric & { total: number };
  passRate: number | null;
  avgScore: number | null;
  budget: Metric;
  quarters: {
    quarter: number;
    label: string;
    plannedRuns: number;
    actualRuns: number;
    plannedPeople: number;
    actualPeople: number;
  }[];
  holdings: HoldingRow[];
  mix: { value: string; label: string; hours: number; runs: number }[];
  paths: { id: string; name: string; inScope: number; completed: number; avgProgress: number }[];
  unplannedRuns: { id: string; title: string; course: string; status: string }[];
};

const metric = (actual: number, target: number | null, elapsed: number): Metric => {
  const percent = achievement(actual, target);
  return { actual, target, percent, tone: targetTone(percent, elapsed) };
};

/** Years that have a plan or a dated run, newest first (always includes the current year). */
export async function overviewYears(): Promise<number[]> {
  const [plans, runs] = await Promise.all([
    db.learningPlan.findMany({ select: { year: true } }),
    db.learningRun.findMany({ where: { startDate: { not: null } }, select: { startDate: true } }),
  ]);
  const years = new Set([
    currentJalaliYear(),
    ...plans.map((p) => p.year),
    ...runs.map((r) => jalaliYearQuarter(r.startDate!).year),
  ]);
  return [...years].sort((a, b) => b - a);
}

/**
 * Everything the macro view shows for a Jalali year (D-912). A run belongs to the year of its
 * start date, or to its plan row's year when it has no date.
 */
export async function learningOverview(year: number): Promise<Overview> {
  const now = new Date();
  const today = dateToJalali(now);
  const dayOfYear = (today.jm <= 6 ? (today.jm - 1) * 31 : 186 + (today.jm - 7) * 30) + today.jd;
  const elapsed = yearElapsed(year, today.jy, dayOfYear);

  const [plan, population, allRuns, pathScopes] = await Promise.all([
    planOfYear(year),
    learningPopulation(),
    db.learningRun.findMany({
      select: {
        id: true,
        title: true,
        status: true,
        startDate: true,
        cost: true,
        planItemId: true,
        planItem: { select: { plan: { select: { year: true } } } },
        course: { select: { title: true, learningType: true } },
        enrollments: { select: { personId: true, status: true, earnedHours: true, achievedPercent: true } },
      },
    }),
    activePathScopes(),
  ]);
  const items = plan
    ? await db.learningPlanItem.findMany({
        where: { planId: plan.id },
        select: { id: true, quarter: true, plannedRuns: true, plannedParticipants: true },
      })
    : [];

  const runs = allRuns
    .map((r) => {
      const yq = r.startDate ? jalaliYearQuarter(r.startDate) : null;
      return { ...r, year: yq?.year ?? r.planItem?.plan.year ?? null, quarter: yq?.quarter ?? null };
    })
    .filter((r) => r.year === year);
  const live = runs.filter((r) => r.status !== "cancelled");
  const enr = live.flatMap((r) => r.enrollments.map((e) => ({ ...e, run: r })));
  const active = enr.filter((e) => !DROPPED.includes(e.status as EnrollmentStatus));
  const graded = enr.filter((e) => e.status === "passed" || e.status === "failed");
  const hoursOf = (e: (typeof enr)[number]) => (e.earnedHours === null ? 0 : e.earnedHours.toNumber());

  // Population and its holdings.
  const pop = population.length;
  const targetHours = plan?.targetHoursPerPerson ?? null;
  const targetPart = plan?.targetParticipationPercent ?? null;
  const totalHours = round(
    enr.reduce((a, e) => a + hoursOf(e), 0),
    1,
  );
  const participants = new Set(active.map((e) => e.personId));
  const personHolding = new Map(population.map((p) => [p.id, p.holding]));

  const holdingMap = new Map<
    string,
    { id: string; name: string; people: Set<string>; part: Set<string>; hours: number }
  >();
  const bucket = (h: { id: string; name: string } | null | undefined) => {
    const key = h?.id ?? "none";
    if (!holdingMap.has(key))
      holdingMap.set(key, {
        id: key,
        name: h?.name ?? "بدون هلدینگ / سمت جاری",
        people: new Set(),
        part: new Set(),
        hours: 0,
      });
    return holdingMap.get(key)!;
  };
  for (const p of population) bucket(p.holding).people.add(p.id);
  for (const e of active)
    if (personHolding.has(e.personId)) bucket(personHolding.get(e.personId)).part.add(e.personId);
  for (const e of enr)
    if (personHolding.has(e.personId)) bucket(personHolding.get(e.personId)).hours += hoursOf(e);
  const overrides = new Map((plan?.targets ?? []).map((t) => [t.orgUnitId, t]));
  const holdings: HoldingRow[] = [...holdingMap.values()]
    .map((h) => {
      const t = overrides.get(h.id);
      const tHours = t?.targetHoursPerPerson ?? targetHours;
      const tPart = t?.targetParticipationPercent ?? targetPart;
      const n = h.people.size;
      return {
        id: h.id,
        name: h.name,
        population: n,
        participants: h.part.size,
        participation: metric(n ? round((h.part.size / n) * 100, 0) : 0, tPart, elapsed),
        hours: round(h.hours, 1),
        perPerson: metric(n ? round(h.hours / n, 1) : 0, tHours, elapsed),
      };
    })
    .sort((a, b) => (a.id === "none" ? 1 : b.id === "none" ? -1 : b.population - a.population));

  // Plan rows executed (at least one live run).
  const itemsWithRun = new Set(live.flatMap((r) => (r.planItemId ? [r.planItemId] : [])));
  const itemsDone = items.filter((i) => itemsWithRun.has(i.id)).length;

  const quarters = [
    ...QUARTERS.map((q) => ({ value: q.value as number, label: q.label as string })),
    { value: 0, label: "طول سال / بی‌تاریخ" },
  ].map((q) => {
    const its = items.filter((i) => (i.quarter ?? 0) === q.value);
    const rs = live.filter((r) => (r.quarter ?? 0) === q.value);
    return {
      quarter: q.value,
      label: q.label,
      plannedRuns: its.reduce((a, i) => a + i.plannedRuns, 0),
      actualRuns: rs.length,
      plannedPeople: its.reduce((a, i) => a + i.plannedParticipants, 0),
      actualPeople: rs.reduce(
        (a, r) => a + r.enrollments.filter((e) => !DROPPED.includes(e.status as EnrollmentStatus)).length,
        0,
      ),
    };
  });

  const mix = LEARNING_TYPES.map((t) => {
    const rs = live.filter((r) => learningTypeOf(r.course.learningType).value === t.value);
    return {
      value: t.value as string,
      label: t.label as string,
      runs: rs.length,
      hours: round(
        rs.flatMap((r) => r.enrollments).reduce((a, e) => a + (e.earnedHours?.toNumber() ?? 0), 0),
        1,
      ),
    };
  });

  // Learning paths: progress of the people in scope.
  const passed = await passedCourses(population.map((p) => p.id));
  const paths = pathScopes.map((path) => {
    const inScope = population.filter((p) => pathCovers(path, p.seat));
    const progress = inScope.map((p) => pathProgress(path.steps, passed.get(p.id) ?? new Set()));
    return {
      id: path.id,
      name: path.name,
      inScope: inScope.length,
      completed: progress.filter((x) => x.currentStage === null).length,
      avgProgress: progress.length
        ? Math.round(progress.reduce((a, x) => a + x.percent, 0) / progress.length)
        : 0,
    };
  });

  const spent = live.reduce((a, r) => a + (r.cost?.toNumber() ?? 0), 0);
  const budgetTarget = plan ? (plan.budget ?? (plan.totals.plannedBudget || null)) : null;
  return {
    year,
    elapsed,
    plan,
    population: { total: pop, withSeat: population.filter((p) => p.seat).length },
    manHours: metric(totalHours, targetHours !== null ? round(targetHours * pop, 0) : null, elapsed),
    perPerson: metric(pop ? round(totalHours / pop, 1) : 0, targetHours, elapsed),
    participation: {
      ...metric(pop ? round((participants.size / pop) * 100, 0) : 0, targetPart, elapsed),
      people: participants.size,
    },
    trained: new Set(enr.filter((e) => e.status === "passed").map((e) => e.personId)).size,
    runs: {
      planned: plan?.totals.plannedRuns ?? 0,
      live: live.length,
      finished: live.filter((r) => r.status === "finished").length,
      cancelled: runs.length - live.length,
      unplanned: live.filter((r) => !r.planItemId).length,
    },
    items: { ...metric(itemsDone, items.length || null, elapsed), total: items.length },
    passRate: graded.length
      ? round((graded.filter((e) => e.status === "passed").length / graded.length) * 100, 0)
      : null,
    avgScore: graded.length
      ? round(graded.reduce((a, e) => a + (e.achievedPercent?.toNumber() ?? 0), 0) / graded.length, 1)
      : null,
    // Spending is «good» while under budget: judge the share spent against the share of year elapsed.
    budget: metric(spent, budgetTarget, elapsed),
    quarters,
    holdings,
    mix,
    paths,
    unplannedRuns: live
      .filter((r) => !r.planItemId)
      .map((r) => ({ id: r.id, title: r.title, course: r.course.title, status: r.status })),
  };
}
