import "server-only";
import { isoDate, todayDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { notFound } from "@/lib/errors";
import { round } from "@/lib/normalize";
import { currentSeats } from "@/modules/assignments/service";
import { planActionOf, planStatusOf } from "@/modules/development-plans/kinds";
import { gapNeeds } from "@/modules/development-plans/service";
import { deliveryModeOf, learningTypeOf } from "@/modules/learning-courses/kinds";
import { activePathScopes } from "@/modules/learning-paths/service";
import { passedCourses } from "@/modules/learning-plans/population";
import { pathCovers, pathProgress } from "@/modules/learning-plans/rules";
import { attendanceStatusOf, enrollmentStatusOf, runStatusOf } from "@/modules/learning-runs/kinds";

const num = (d: { toNumber(): number } | null | undefined) => (d == null ? null : d.toNumber());

export type MyCourse = {
  id: string;
  course: string;
  run: string;
  learningTypeLabel: string;
  deliveryLabel: string;
  /** current | upcoming | past */
  when: "current" | "upcoming" | "past";
  startDate: string | null;
  endDate: string | null;
  instructor: string | null;
  location: string | null;
  onlineUrl: string | null;
  runStatusLabel: string;
  statusLabel: string;
  statusTone: string;
  /** Results only after the run's results are recorded (`finishedAt`). */
  finished: boolean;
  attendancePercent: number | null;
  achievedPercent: number | null;
  earnedHours: number | null;
  /** Whether a SpotPlayer licence exists; the key itself is fetched on demand (D-1710). */
  hasLicense: boolean;
  links: { title: string; url: string }[];
  sessions: {
    date: string;
    startTime: string | null;
    hours: number;
    topic: string | null;
    attendance: string | null;
  }[];
};

export type MyLearning = {
  courses: MyCourse[];
  totals: { passed: number; hours: number; open: number };
  paths: {
    name: string;
    percent: number;
    requiredDone: number;
    requiredTotal: number;
    currentStage: number | null;
    next: string[];
  }[];
  plan: {
    id: string;
    competency: string;
    action: string;
    course: string | null;
    statusLabel: string;
    statusTone: string;
  }[];
  /** Courses that fit the person's development areas — names only, no scores or gaps (D-1709). */
  suggestions: { courseId: string; title: string; hours: number; competencies: string[] }[];
};

/** Plan items the person sees: decided ones; proposals and rejected/cancelled stay internal. */
const VISIBLE_PLAN = ["approved", "in_progress", "done"];

function whenOf(
  start: string | null,
  end: string | null,
  finished: boolean,
  today: string,
): MyCourse["when"] {
  if (finished || (end && end < today)) return "past";
  if (start && start > today) return "upcoming";
  return "current";
}

export async function myLearning(personId: string): Promise<MyLearning> {
  const today = isoDate(todayDate())!;
  const [rows, items, seats, passed, paths, needs] = await Promise.all([
    db.learningEnrollment.findMany({
      where: { personId, run: { status: { not: "cancelled" } } },
      select: {
        id: true,
        status: true,
        attendancePercent: true,
        achievedPercent: true,
        earnedHours: true,
        spotPlayerLicense: true,
        attendance: { select: { sessionId: true, status: true } },
        run: {
          select: {
            title: true,
            code: true,
            status: true,
            delivery: true,
            startDate: true,
            endDate: true,
            instructor: true,
            location: true,
            onlineUrl: true,
            finishedAt: true,
            sessions: { orderBy: { sortOrder: "asc" } },
            course: {
              select: {
                title: true,
                learningType: true,
                links: { select: { title: true, url: true }, orderBy: { sortOrder: "asc" } },
              },
            },
          },
        },
      },
      orderBy: [{ run: { startDate: { sort: "desc", nulls: "first" } } }, { createdAt: "desc" }],
    }),
    db.developmentPlanItem.findMany({
      where: { personId, status: { in: VISIBLE_PLAN } },
      select: {
        id: true,
        status: true,
        actionType: true,
        competency: { select: { name: true, category: true } },
        course: { select: { title: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    currentSeats([personId]),
    passedCourses([personId]),
    activePathScopes(),
    gapNeeds(personId),
  ]);

  const courses = rows.map((e): MyCourse => {
    const r = e.run;
    const s = enrollmentStatusOf(e.status);
    const finished = r.finishedAt !== null;
    const start = isoDate(r.startDate);
    const end = isoDate(r.endDate);
    const marks = new Map(e.attendance.map((a) => [a.sessionId, a.status]));
    return {
      id: e.id,
      course: r.course.title,
      run: r.code ? `${r.title} (${r.code})` : r.title,
      learningTypeLabel: learningTypeOf(r.course.learningType).label,
      deliveryLabel: deliveryModeOf(r.delivery).label,
      when: whenOf(start, end, finished, today),
      startDate: start,
      endDate: end,
      instructor: r.instructor,
      location: r.location,
      onlineUrl: r.onlineUrl,
      runStatusLabel: runStatusOf(r.status).label,
      statusLabel: s.label,
      statusTone: s.tone,
      finished,
      attendancePercent: num(e.attendancePercent),
      achievedPercent: finished ? num(e.achievedPercent) : null,
      earnedHours: finished ? num(e.earnedHours) : null,
      hasLicense: !!e.spotPlayerLicense,
      links: r.course.links,
      sessions: r.sessions.map((x) => {
        const mark = marks.get(x.id);
        return {
          date: isoDate(x.sessionDate)!,
          startTime: x.startTime,
          hours: x.hours.toNumber(),
          topic: x.topic,
          attendance: mark ? attendanceStatusOf(mark).label : null,
        };
      }),
    };
  });

  const seat = seats.get(personId);
  const done = passed.get(personId) ?? new Set<string>();
  const myPaths = paths.filter((p) => pathCovers(p, seat));
  const courseIds = [...new Set(myPaths.flatMap((p) => p.steps.map((s) => s.courseId)))];
  const titles = new Map<string, string>();
  if (courseIds.length) {
    const found = await db.learningCourse.findMany({
      where: { id: { in: courseIds } },
      select: { id: true, title: true },
    });
    for (const c of found) titles.set(c.id, c.title);
  }

  // Suggestions: never for psychological competencies, and without any number (D-1709).
  const psych = new Set<string>();
  if (needs?.needs.length) {
    const found = await db.competency.findMany({
      where: { id: { in: needs.needs.map((n) => n.competencyId) }, category: "psychological" },
      select: { id: true },
    });
    for (const c of found) psych.add(c.id);
  }
  const byCourse = new Map<string, { title: string; competencies: string[] }>();
  for (const n of needs?.needs ?? []) {
    if (psych.has(n.competencyId)) continue;
    for (const c of n.suggestions) {
      const cur = byCourse.get(c.courseId) ?? { title: c.title, competencies: [] };
      cur.competencies.push(n.name);
      byCourse.set(c.courseId, cur);
    }
  }
  const hours = new Map<string, number>();
  if (byCourse.size) {
    const found = await db.learningCourse.findMany({
      where: { id: { in: [...byCourse.keys()] } },
      select: { id: true, durationHours: true },
    });
    for (const c of found) hours.set(c.id, c.durationHours.toNumber());
  }

  return {
    courses,
    totals: {
      passed: rows.filter((e) => e.status === "passed").length,
      hours: round(
        courses.reduce((s, c) => s + (c.earnedHours ?? 0), 0),
        1,
      ),
      open: rows.filter((e) => e.status === "registered" || e.status === "in_progress").length,
    },
    paths: myPaths.map((p) => {
      const pr = pathProgress(p.steps, done);
      return {
        name: p.name,
        percent: pr.percent,
        requiredDone: pr.requiredDone,
        requiredTotal: pr.requiredTotal,
        currentStage: pr.currentStage,
        next: pr.next.map((id) => titles.get(id) ?? "—"),
      };
    }),
    plan: items
      .filter((i) => i.competency.category !== "psychological")
      .map((i) => {
        const s = planStatusOf(i.status);
        return {
          id: i.id,
          competency: i.competency.name,
          action: planActionOf(i.actionType).label,
          course: i.course?.title ?? null,
          statusLabel: s.label,
          statusTone: s.tone,
        };
      }),
    suggestions: [...byCourse.entries()].map(([courseId, v]) => ({
      courseId,
      title: v.title,
      hours: hours.get(courseId) ?? 0,
      competencies: v.competencies,
    })),
  };
}

/**
 * The SpotPlayer licence of ONE of the person's own enrollments (D-1710). The ownership check is
 * in the query itself: someone else's enrollment id is «not found», exactly like a missing one.
 */
export async function myLicense(personId: string, enrollmentId: string) {
  const e = await db.learningEnrollment.findFirst({
    where: { id: enrollmentId, personId },
    select: { spotPlayerLicense: true, spotPlayerUrl: true },
  });
  if (!e) throw notFound();
  if (!e.spotPlayerLicense && !e.spotPlayerUrl) throw notFound("برای این دوره لایسنسی ثبت نشده است");
  return { license: e.spotPlayerLicense, url: e.spotPlayerUrl };
}
