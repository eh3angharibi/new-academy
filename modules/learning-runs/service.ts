import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { isoDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle } from "@/lib/normalize";
import { assertDistinctName } from "@/lib/unique";
import { fullName } from "@/lib/utils";
import { kindsFor } from "@/modules/entry-paths/kinds";
import { criterionSourceOf, deliveryModeOf, type DeliveryMode } from "@/modules/learning-courses/kinds";
import { quarterLabel } from "@/modules/learning-plans/kinds";
import { DROPPED, runStatusOf, type EnrollmentStatus, type RunStatus } from "./kinds";
import { parseCriteria, snapshotCriteria } from "./rules";
import type { RunCourseOption, RunDto, RunValues, SessionsValues } from "./schema";

registerTableLabels({
  learning_runs: "اجراهای دوره",
  learning_sessions: "جلسات دوره",
  learning_enrollments: "شرکت‌کنندگان دوره",
  learning_attendance: "حضور و غیاب",
});

const include = {
  course: { select: { id: true, title: true, durationHours: true, passThreshold: true } },
  entryPath: { select: { id: true, name: true } },
  sessions: { orderBy: { sortOrder: "asc" } },
  finishedBy: { select: { firstName: true, lastName: true } },
  enrollments: { select: { status: true } },
  planItem: { select: { id: true, planId: true, quarter: true, plan: { select: { year: true } } } },
} as const;
type Row = Prisma.LearningRunGetPayload<{ include: typeof include }>;

const ORDER: Prisma.LearningRunOrderByWithRelationInput[] = [
  { startDate: { sort: "desc", nulls: "first" } },
  { createdAt: "desc" },
];

function toDto(r: Row): RunDto {
  const statuses = r.enrollments.map((e) => e.status as EnrollmentStatus);
  const sessions = r.sessions.map((s) => ({
    id: s.id,
    sessionDate: isoDate(s.sessionDate)!,
    startTime: s.startTime,
    hours: Number(s.hours),
    topic: s.topic,
  }));
  const courseHours = Number(r.course.durationHours);
  return {
    id: r.id,
    code: r.code,
    title: r.title,
    course: { ...r.course, durationHours: courseHours },
    entryPath: r.entryPath,
    delivery: deliveryModeOf(r.delivery).value as DeliveryMode,
    deliveryLabel: deliveryModeOf(r.delivery).label,
    spotPlayer: deliveryModeOf(r.delivery).spotPlayer,
    startDate: isoDate(r.startDate),
    endDate: isoDate(r.endDate),
    instructor: r.instructor,
    location: r.location,
    onlineUrl: r.onlineUrl,
    capacity: r.capacity,
    status: runStatusOf(r.status).value as RunStatus,
    statusLabel: runStatusOf(r.status).label,
    cancelReason: r.cancelReason,
    note: r.note,
    criteria: parseCriteria(r.criteria),
    planItem: r.planItem
      ? {
          id: r.planItem.id,
          planId: r.planItem.planId,
          label: `برنامه‌ی ${r.planItem.plan.year} — ${quarterLabel(r.planItem.quarter)}`,
        }
      : null,
    cost: r.cost === null ? null : r.cost.toNumber(),
    sessions,
    totalHours: sessions.length
      ? Math.round(sessions.reduce((a, s) => a + s.hours, 0) * 10) / 10
      : courseHours,
    counts: {
      enrolled: statuses.length,
      active: statuses.filter((s) => !DROPPED.includes(s)).length,
      passed: statuses.filter((s) => s === "passed").length,
      failed: statuses.filter((s) => s === "failed").length,
      dropped: statuses.filter((s) => DROPPED.includes(s)).length,
    },
    finishedAt: r.finishedAt?.toISOString() ?? null,
    finishedBy: r.finishedBy ? fullName(r.finishedBy) : null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

export async function getRunDto(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await db.learningRun.findUnique({ where: { id }, include });
  return r ? toDto(r) : null;
}

const toData = (d: RunValues) => ({
  code: d.code ? normalizeTitle(d.code) : null,
  title: normalizeTitle(d.title),
  entryPathId: d.entryPathId,
  delivery: d.delivery,
  startDate: d.startDate,
  endDate: d.endDate,
  instructor: d.instructor ? normalizeTitle(d.instructor) : null,
  location: d.location?.trim() || null,
  onlineUrl: d.onlineUrl,
  capacity: d.capacity,
  status: d.status,
  cancelReason: d.status === "cancelled" ? d.cancelReason?.trim() || null : null,
  note: d.note?.trim() || null,
  planItemId: d.planItemId,
  cost: d.cost,
});

/** Title unique per course, code unique overall, and the programme is a learning entry path. */
async function validate(
  d: ReturnType<typeof toData>,
  courseId: string,
  exceptId?: string,
  currentPlanItemId?: string | null,
) {
  const others = await db.learningRun.findMany({
    where: exceptId ? { id: { not: exceptId } } : {},
    select: { title: true, code: true, courseId: true },
  });
  assertDistinctName(
    others.filter((o) => o.courseId === courseId).map((o) => o.title),
    d.title,
    `اجرای «${d.title}» برای همین دوره قبلاً ثبت شده است`,
    "title",
  );
  if (d.code) {
    assertDistinctName(
      others.flatMap((o) => (o.code ? [o.code] : [])),
      d.code,
      `کد «${d.code}» برای اجرای دیگری ثبت شده است`,
      "code",
    );
  }
  if (d.entryPathId) {
    const p = await db.assignmentEntryPath.findUnique({
      where: { id: d.entryPathId },
      select: { kind: true },
    });
    if (!p || !kindsFor("learning").includes(p.kind as never)) {
      throw badRequest("نحوه‌ی ورود باید از نوع توسعه و یادگیری باشد", { entryPathId: "گزینه‌ی نامعتبر" });
    }
  }
  // A plan row of the same course, in a plan that is not closed (unless the run already had it).
  if (d.planItemId && d.planItemId !== currentPlanItemId) {
    const item = await db.learningPlanItem.findUnique({
      where: { id: d.planItemId },
      select: { courseId: true, plan: { select: { status: true } } },
    });
    if (!item || item.courseId !== courseId || item.plan.status === "closed") {
      throw badRequest("ردیف برنامه باید از همین دوره و در برنامه‌ی باز باشد", {
        planItemId: "گزینه‌ی نامعتبر",
      });
    }
  }
}

/** A finished run is read-only until its results are reopened. */
export async function assertRunEditable(id: string) {
  const r = await db.learningRun.findUnique({ where: { id }, select: { finishedAt: true } });
  if (!r) throw notFound();
  if (r.finishedAt) throw conflict("نتایج این دوره ثبت شده است؛ برای تغییر ابتدا نتایج را بازگشایی کنید");
}

export const runService: CrudService<RunValues, RunValues, RunDto> = {
  /** `?status=` / `?courseId=` filter. */
  async list(_user, query) {
    const status = query.get("status");
    const courseId = query.get("courseId");
    const rows = await db.learningRun.findMany({
      where: { ...(status ? { status } : {}), ...(courseId ? { courseId } : {}) },
      include,
      orderBy: ORDER,
    });
    return rows.map(toDto);
  },

  get: (_user, id) => getRunDto(id),

  async create(_user, values) {
    const course = await db.learningCourse.findUnique({
      where: { id: values.courseId },
      select: { isActive: true, criteria: { orderBy: { sortOrder: "asc" } } },
    });
    if (!course?.isActive)
      throw badRequest("دوره‌ی فعالی انتخاب کنید", { courseId: "دوره معتبر یا فعال نیست" });
    const data = toData(values);
    await validate(data, values.courseId);
    const criteria = snapshotCriteria(
      course.criteria.map((c) => ({
        label: c.label,
        weight: c.weight,
        source: criterionSourceOf(c.source).value,
      })),
    );
    const r = await db.learningRun.create({ data: { ...data, courseId: values.courseId, criteria } });
    return (await getRunDto(r.id))!;
  },

  async update(_user, id, values) {
    const cur = await db.learningRun.findUnique({
      where: { id },
      select: { courseId: true, planItemId: true },
    });
    if (!cur) throw notFound();
    if (cur.courseId !== values.courseId)
      throw badRequest("دوره‌ی یک اجرا قابل تغییر نیست", { courseId: "ثابت" });
    await assertRunEditable(id);
    const data = toData(values);
    await validate(data, cur.courseId, id, cur.planItemId);
    await db.learningRun.update({ where: { id }, data });
    return (await getRunDto(id))!;
  },

  async remove(_user, id) {
    const n = await db.learningEnrollment.count({ where: { runId: id } });
    if (n) throw conflict("این اجرا شرکت‌کننده دارد؛ ابتدا شرکت‌کنندگان را حذف کنید یا اجرا را لغو کنید");
    await db.learningRun.delete({ where: { id } });
  },
};

/**
 * Replaces a run's sessions (D-905): rows with an id are updated (their attendance stays),
 * missing ones are deleted with their attendance, new ones are created; order = date, time.
 */
export async function saveSessions(runId: string, v: SessionsValues) {
  await assertRunEditable(runId);
  const existing = new Set(
    (await db.learningSession.findMany({ where: { runId }, select: { id: true } })).map((s) => s.id),
  );
  v.sessions.forEach((s, i) => {
    if (s.id && !existing.has(s.id))
      throw badRequest("جلسه معتبر نیست", { [`sessions.${i}.sessionDate`]: "نامعتبر" });
  });
  const sorted = [...v.sessions].sort(
    (a, b) =>
      a.sessionDate.getTime() - b.sessionDate.getTime() ||
      (a.startTime ?? "").localeCompare(b.startTime ?? ""),
  );
  const keep = sorted.flatMap((s) => (s.id ? [s.id] : []));
  const row = (s: (typeof sorted)[number], sortOrder: number) => ({
    sessionDate: s.sessionDate,
    startTime: s.startTime,
    hours: Math.round(s.hours * 10) / 10,
    topic: s.topic?.trim() || null,
    sortOrder,
  });
  await db.$transaction([
    db.learningSession.deleteMany({ where: { runId, id: { notIn: keep } } }),
    // Free the (run, order) slots before writing the final order.
    ...keep.map((id, i) => db.learningSession.update({ where: { id }, data: { sortOrder: -(i + 1) } })),
    ...sorted.map((s, i) =>
      s.id
        ? db.learningSession.update({ where: { id: s.id }, data: row(s, i + 1) })
        : db.learningSession.create({ data: { runId, ...row(s, i + 1) } }),
    ),
  ]);
}

/** Active courses (+ the run's own) for the run form, with what the form pre-fills. */
export async function courseOptionsForRuns(keepId?: string) {
  const rows = await db.learningCourse.findMany({
    where: { OR: [{ isActive: true }, ...(keepId ? [{ id: keepId }] : [])] },
    select: { id: true, title: true, code: true, delivery: true, instructor: true, isActive: true },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
  });
  return rows.map((c) => ({
    value: c.id,
    label: `${c.title}${c.code ? ` (${c.code})` : ""}${c.isActive ? "" : " (غیرفعال)"}`,
    delivery: c.delivery as DeliveryMode,
    instructor: c.instructor,
  })) satisfies RunCourseOption[];
}
