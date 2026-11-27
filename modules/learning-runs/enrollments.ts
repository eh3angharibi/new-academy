import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound } from "@/lib/errors";
import { toEnglishDigits } from "@/lib/normalize";
import { fullName } from "@/lib/utils";
import { detachPlanItems, syncPlanItems } from "@/modules/development-plans/sync";
import { prerequisiteWarnings } from "@/modules/learning-paths/service";
import {
  recordEnrollmentEvents,
  recordRunResultEvents,
  removeEnrollmentEvents,
  removeRunResultEvents,
} from "@/modules/person-events/service";
import {
  DROPPED,
  OPEN_RUN_STATUSES,
  attendanceStatusOf,
  enrollmentSourceOf,
  enrollmentStatusOf,
  type AttendanceStatus,
  type EnrollmentSource,
  type EnrollmentStatus,
  type RunStatus,
} from "./kinds";
import {
  achievedPercent,
  attendancePercent,
  cleanScores,
  earnedHours,
  missingCriteria,
  parseCriteria,
  type RunCriterion,
} from "./rules";
import type { AttendanceValues, EnrollmentDto, EnrollmentValues, EnrollValues, ScoresValues } from "./schema";
import { assertRunEditable } from "./service";

const include = {
  person: { select: { id: true, firstName: true, lastName: true, nationalId: true, mobile: true } },
  attendance: { select: { sessionId: true, status: true } },
} as const;
type Row = Prisma.LearningEnrollmentGetPayload<{ include: typeof include }>;
type RunCtx = { criteria: RunCriterion[]; finished: boolean };

const num = (d: { toNumber(): number } | null) => (d === null ? null : d.toNumber());

function toDto(r: Row, run: RunCtx): EnrollmentDto {
  const scores = cleanScores(r.scores, run.criteria);
  const att = num(r.attendancePercent);
  const dropped = DROPPED.includes(r.status as EnrollmentStatus);
  return {
    id: r.id,
    runId: r.runId,
    person: {
      id: r.person.id,
      fullName: fullName(r.person),
      nationalId: r.person.nationalId,
      mobile: r.person.mobile,
    },
    source: enrollmentSourceOf(r.source).value as EnrollmentSource,
    sourceLabel: enrollmentSourceOf(r.source).label,
    status: enrollmentStatusOf(r.status).value as EnrollmentStatus,
    statusLabel: enrollmentStatusOf(r.status).label,
    scores,
    attendance: Object.fromEntries(
      r.attendance.map((a) => [a.sessionId, attendanceStatusOf(a.status).value as AttendanceStatus]),
    ),
    attendancePercent: att,
    achievedPercent:
      run.finished || dropped ? num(r.achievedPercent) : achievedPercent(run.criteria, scores, att),
    earnedHours: num(r.earnedHours),
    missing: dropped ? [] : missingCriteria(run.criteria, scores, att).map((c) => c.label),
    spotPlayerLicense: r.spotPlayerLicense,
    spotPlayerUrl: r.spotPlayerUrl,
    note: r.note,
  };
}

async function runCtx(runId: string) {
  const run = await db.learningRun.findUnique({
    where: { id: runId },
    select: {
      status: true,
      capacity: true,
      criteria: true,
      finishedAt: true,
      course: { select: { id: true, durationHours: true, passThreshold: true } },
      sessions: { select: { id: true, hours: true } },
    },
  });
  if (!run) throw notFound();
  return { ...run, criteriaList: parseCriteria(run.criteria) };
}

export async function listEnrollments(runId: string): Promise<EnrollmentDto[]> {
  const run = await runCtx(runId);
  const rows = await db.learningEnrollment.findMany({
    where: { runId },
    include,
    orderBy: [{ person: { lastName: "asc" } }, { person: { firstName: "asc" } }],
  });
  return rows.map((r) => toDto(r, { criteria: run.criteriaList, finished: !!run.finishedAt }));
}

export async function getEnrollment(id: string): Promise<EnrollmentDto | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await db.learningEnrollment.findUnique({ where: { id }, include });
  if (!r) return null;
  const run = await runCtx(r.runId);
  return toDto(r, { criteria: run.criteriaList, finished: !!run.finishedAt });
}

/** Adds people to an open run; people already in it are skipped; capacity counts active people. */
export async function enrollPeople(runId: string, v: EnrollValues, actor: CurrentUser) {
  const run = await runCtx(runId);
  if (run.finishedAt || !OPEN_RUN_STATUSES.includes(run.status as RunStatus)) {
    throw conflict("به اجرای پایان‌یافته یا لغوشده شرکت‌کننده اضافه نمی‌شود");
  }
  const ids = [...new Set(v.personIds)];
  const [people, existing] = await Promise.all([
    db.personProfile.findMany({ where: { id: { in: ids } }, select: { id: true } }),
    db.learningEnrollment.findMany({ where: { runId }, select: { personId: true, status: true } }),
  ]);
  if (people.length !== ids.length)
    throw badRequest("فرد معتبر نیست", { personIds: "یکی از افراد معتبر نیست" });
  const have = new Set(existing.map((e) => e.personId));
  const fresh = ids.filter((id) => !have.has(id));
  const active = existing.filter((e) => !DROPPED.includes(e.status as EnrollmentStatus)).length;
  if (run.capacity && active + fresh.length > run.capacity) {
    throw conflict(`ظرفیت این اجرا ${run.capacity} نفر است و ${active} نفر ثبت‌نام کرده‌اند`, {
      personIds: "بیش از ظرفیت",
    });
  }
  const created = await db.learningEnrollment.createManyAndReturn({
    data: fresh.map((personId) => ({ runId, personId, source: v.source })),
    select: { id: true },
  });
  await recordEnrollmentEvents(
    created.map((c) => c.id),
    actor.id,
  );
  // Learning paths (D-908): enrol anyway, but say who lacks the earlier required courses.
  const warnings = await prerequisiteWarnings(run.course.id, fresh);
  const names = warnings.size
    ? new Map(
        (
          await db.personProfile.findMany({
            where: { id: { in: [...warnings.keys()] } },
            select: { id: true, firstName: true, lastName: true },
          })
        ).map((p) => [p.id, fullName(p)]),
      )
    : new Map<string, string>();
  return {
    added: created.length,
    skipped: ids.length - fresh.length,
    prerequisites: [...warnings].map(([id, text]) => `${names.get(id) ?? "—"} (${text})`),
  };
}

/** Status, source, SpotPlayer licence and note. After results, only the licence and note change. */
export async function updateEnrollment(id: string, v: EnrollmentValues, actorId: string | null = null) {
  const cur = await db.learningEnrollment.findUnique({
    where: { id },
    select: { status: true, source: true, run: { select: { finishedAt: true } } },
  });
  if (!cur) throw notFound();
  const licence = { spotPlayerLicense: v.spotPlayerLicense, spotPlayerUrl: v.spotPlayerUrl, note: v.note };
  if (cur.run.finishedAt) {
    if (cur.source !== v.source || (cur.status !== v.status && !["passed", "failed"].includes(cur.status))) {
      throw conflict("نتایج این دوره ثبت شده است؛ فقط لایسنس و یادداشت قابل تغییر است");
    }
    await db.learningEnrollment.update({ where: { id }, data: licence });
  } else {
    await db.learningEnrollment.update({
      where: { id },
      data: { ...licence, status: v.status, source: v.source },
    });
    // A withdrawn / absent participant's IDP item waits for another run (D-917).
    if (cur.status !== v.status) await syncPlanItems([id], actorId);
  }
  return (await getEnrollment(id))!;
}

export async function removeEnrollment(id: string, actorId: string | null = null) {
  const cur = await db.learningEnrollment.findUnique({ where: { id }, select: { runId: true } });
  if (!cur) throw notFound();
  await assertRunEditable(cur.runId);
  await detachPlanItems(id, actorId);
  await db.learningEnrollment.delete({ where: { id } });
  await removeEnrollmentEvents(id);
}

/** Recomputes the stored attendance percent of every enrollment of a run. */
export async function refreshAttendance(runId: string) {
  const rows = await db.learningEnrollment.findMany({
    where: { runId },
    select: { id: true, attendance: { select: { status: true } } },
  });
  await db.$transaction(
    rows.map((r) =>
      db.learningEnrollment.update({
        where: { id: r.id },
        data: { attendancePercent: attendancePercent(r.attendance.map((a) => a.status as AttendanceStatus)) },
      }),
    ),
  );
}

/** Ids in `cells` must be enrollments and sessions of this run. */
async function assertCellsOfRun(runId: string, enrollmentIds: string[], sessionIds: string[] = []) {
  const [e, s] = await Promise.all([
    db.learningEnrollment.count({ where: { runId, id: { in: [...new Set(enrollmentIds)] } } }),
    db.learningSession.count({ where: { runId, id: { in: [...new Set(sessionIds)] } } }),
  ]);
  if (e !== new Set(enrollmentIds).size || s !== new Set(sessionIds).size) {
    throw badRequest("داده‌ی ارسالی با این اجرا جور نیست؛ صفحه را تازه کنید");
  }
}

export async function saveAttendance(runId: string, v: AttendanceValues) {
  await assertRunEditable(runId);
  await assertCellsOfRun(
    runId,
    v.cells.map((c) => c.enrollmentId),
    v.cells.map((c) => c.sessionId),
  );
  await db.$transaction(
    v.cells.map((c) => {
      const where = { enrollmentId_sessionId: { enrollmentId: c.enrollmentId, sessionId: c.sessionId } };
      return c.status
        ? db.learningAttendance.upsert({
            where,
            create: { ...where.enrollmentId_sessionId, status: c.status },
            update: { status: c.status },
          })
        : db.learningAttendance.deleteMany({ where: where.enrollmentId_sessionId });
    }),
  );
  await refreshAttendance(runId);
}

export async function saveScores(runId: string, v: ScoresValues) {
  await assertRunEditable(runId);
  const run = await runCtx(runId);
  const manual = new Set(run.criteriaList.filter((c) => c.source === "manual").map((c) => c.key));
  await assertCellsOfRun(
    runId,
    v.cells.map((c) => c.enrollmentId),
  );
  const byEnrollment = new Map<string, Record<string, number>>();
  for (const c of v.cells) {
    if (!manual.has(c.key)) throw badRequest("معیار ارسالی در این اجرا نیست؛ صفحه را تازه کنید");
    const s = byEnrollment.get(c.enrollmentId) ?? {};
    if (c.value !== "") s[c.key] = c.value;
    byEnrollment.set(c.enrollmentId, s);
  }
  await db.$transaction(
    [...byEnrollment].map(([id, scores]) =>
      db.learningEnrollment.update({ where: { id }, data: { scores } }),
    ),
  );
}

/**
 * Pasted rows «کد ملی ⇥ لایسنس ⇥ لینک» (tab, comma or semicolon; header rows are skipped).
 * Matches by national id among the run's participants; allowed after results too.
 */
export async function importLicenses(runId: string, text: string) {
  await runCtx(runId);
  const rows = await db.learningEnrollment.findMany({
    where: { runId },
    select: { id: true, person: { select: { nationalId: true } } },
  });
  const byNid = new Map(
    rows.flatMap((r) => (r.person.nationalId ? [[r.person.nationalId, r.id] as const] : [])),
  );
  const updates: { id: string; license: string; url: string | null }[] = [];
  const unmatched: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const parts = line.split(/\t|;|,/).map((p) => p.trim());
    const nid = toEnglishDigits(parts[0] ?? "").replace(/\D/g, "");
    if (!nid || !parts[1]) continue;
    const id = byNid.get(nid.padStart(10, "0"));
    if (!id) {
      unmatched.push(nid);
      continue;
    }
    const url = parts[2] && /^https?:\/\//i.test(parts[2]) ? parts[2] : null;
    updates.push({ id, license: parts[1], url });
  }
  await db.$transaction(
    updates.map((u) =>
      db.learningEnrollment.update({
        where: { id: u.id },
        data: { spotPlayerLicense: u.license, ...(u.url ? { spotPlayerUrl: u.url } : {}) },
      }),
    ),
  );
  return { updated: updates.length, unmatched };
}

/**
 * «ثبت نتایج» (D-905): every active participant needs a value for every criterion; then each
 * gets achieved percent, passed / failed by the course threshold and earned hours. The run
 * becomes «پایان‌یافته» and read-only, and report-card events are written.
 */
export async function finishRun(runId: string, actor: CurrentUser) {
  const run = await runCtx(runId);
  if (run.finishedAt) throw conflict("نتایج این دوره قبلاً ثبت شده است");
  if (run.status === "cancelled") throw conflict("اجرای لغوشده نتیجه ندارد");
  const rows = await db.learningEnrollment.findMany({
    where: { runId },
    include,
  });
  const active = rows.filter((r) => !DROPPED.includes(r.status as EnrollmentStatus));
  if (!active.length) throw conflict("این اجرا شرکت‌کننده‌ی فعالی ندارد");
  const incomplete = active
    .map((r) => toDto(r, { criteria: run.criteriaList, finished: false }))
    .filter((d) => d.missing.length);
  if (incomplete.length) {
    const names = incomplete.slice(0, 5).map((d) => `${d.person.fullName} (${d.missing.join("، ")})`);
    throw conflict(
      `نمره‌ی ${incomplete.length} نفر کامل نیست: ${names.join("؛ ")}${incomplete.length > 5 ? " و …" : ""}`,
    );
  }
  const hours = Number(run.course.durationHours);
  const sessions = run.sessions.map((s) => ({ id: s.id, hours: Number(s.hours) }));
  const results = active.map((r) => {
    const achieved = achievedPercent(
      run.criteriaList,
      cleanScores(r.scores, run.criteriaList),
      num(r.attendancePercent),
    )!;
    const passed = achieved >= run.course.passThreshold;
    const marks = new Map(r.attendance.map((a) => [a.sessionId, a.status as AttendanceStatus]));
    return {
      id: r.id,
      passed,
      data: {
        status: passed ? "passed" : "failed",
        achievedPercent: achieved,
        earnedHours: earnedHours(
          sessions.map((s) => ({ hours: s.hours, mark: marks.get(s.id) })),
          hours,
          passed,
        ),
      },
    };
  });
  await db.$transaction([
    ...results.map((r) => db.learningEnrollment.update({ where: { id: r.id }, data: r.data })),
    db.learningRun.update({
      where: { id: runId },
      data: { status: "finished", finishedAt: new Date(), finishedById: actor.id },
    }),
  ]);
  await recordRunResultEvents(runId, actor.id);
  // Passing closes the IDP item; failing sends it back to «تأییدشده» (D-917).
  await syncPlanItems(
    results.map((r) => r.id),
    actor.id,
  );
  return { passed: results.filter((r) => r.passed).length, total: results.length };
}

/** Undoes «ثبت نتایج»: results are cleared and the run is «در حال اجرا» again. */
export async function reopenRun(runId: string, actorId: string | null = null) {
  const run = await runCtx(runId);
  if (!run.finishedAt) throw conflict("نتایج این دوره هنوز ثبت نشده است");
  const graded = await db.learningEnrollment.findMany({
    where: { runId, status: { in: ["passed", "failed"] } },
    select: { id: true },
  });
  await db.$transaction([
    db.learningEnrollment.updateMany({
      where: { id: { in: graded.map((g) => g.id) } },
      data: { status: "in_progress", achievedPercent: null, earnedHours: null },
    }),
    db.learningRun.update({
      where: { id: runId },
      data: { status: "running", finishedAt: null, finishedById: null },
    }),
  ]);
  await removeRunResultEvents(graded.map((g) => g.id));
  await syncPlanItems(
    graded.map((g) => g.id),
    actorId,
  );
}
