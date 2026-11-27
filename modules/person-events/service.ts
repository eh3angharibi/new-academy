import "server-only";
import { isoDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { fullName } from "@/lib/utils";
import { candidateStatusOf, recommendationOf } from "@/modules/assessment-centers/kinds";
import { eventKindOf, type EventKind, type PersonEventDto } from "./kinds";

type EventInput = {
  personId: string;
  kind: EventKind;
  occurredAt: Date;
  title: string;
  detail?: string | null;
  refType?: "assignment" | "candidate" | "enrollment" | "certificate" | "development_plan_item";
  refId?: string;
  confidential?: boolean;
  actorId?: string | null;
};

/**
 * Writes report-card events (D-812). Never throws: a timeline failure is logged and must not
 * undo the change it describes (same policy as the audit log).
 */
async function safely(fn: () => Promise<unknown>, what: string) {
  try {
    await fn();
  } catch (e) {
    logger.error(`person_events.${what}_failed`, e);
  }
}

export const recordPersonEvent = (e: EventInput) =>
  safely(() => db.personEvent.create({ data: { ...e, detail: e.detail ?? null } }), "record");

/**
 * Rebuilds the start / end events of one seat assignment from its current dates (called after
 * create, update or the automatic close of a previous seat), or removes them when it is gone.
 */
export const syncAssignmentEvents = (assignmentId: string, actorId?: string | null) =>
  safely(async () => {
    const a = await db.personJobAssignment.findUnique({
      where: { id: assignmentId },
      include: { workPost: { include: { jobTitle: true, orgUnit: true } } },
    });
    const ref = { refType: "assignment", refId: assignmentId } as const;
    await db.personEvent.deleteMany({ where: ref });
    if (!a) return;
    const seat = `«${a.workPost.jobTitle.name}» — ${a.workPost.orgUnit.name}`;
    await db.personEvent.createMany({
      data: [
        {
          personId: a.personId,
          kind: "assignment_started",
          occurredAt: a.effectiveFrom,
          title: `انتصاب در سمت ${seat}`,
          actorId,
          ...ref,
        },
        ...(a.effectiveTo
          ? [
              {
                personId: a.personId,
                kind: "assignment_ended",
                occurredAt: a.effectiveTo,
                title: `پایان تصدی سمت ${seat}`,
                actorId,
                ...ref,
              },
            ]
          : []),
      ],
    });
  }, "assignment");

/** Keeps the «معرفی به کانون» event of a candidate in step with its nomination. */
export const syncNominationEvent = (candidateId: string, actorId?: string | null) =>
  safely(async () => {
    const c = await db.assessmentCandidate.findUnique({
      where: { id: candidateId },
      include: {
        center: { select: { title: true } },
        targetJobTitle: { select: { name: true } },
        nominatingUnit: { select: { name: true } },
      },
    });
    const where = { refType: "candidate", refId: candidateId, kind: "center_nominated" };
    await db.personEvent.deleteMany({ where });
    if (!c) return;
    await db.personEvent.create({
      data: {
        personId: c.personId,
        kind: "center_nominated",
        occurredAt: c.nominationLetterDate ?? c.createdAt,
        title: `معرفی به کانون «${c.center.title}» برای سمت «${c.targetJobTitle.name}»`,
        detail:
          [
            c.nominatingUnit && `معرفی‌کننده: ${c.nominatingUnit.name}`,
            c.nominationLetterNo && `نامه‌ی ${c.nominationLetterNo}`,
          ]
            .filter(Boolean)
            .join(" · ") || null,
        refType: "candidate",
        refId: candidateId,
        actorId: actorId ?? null,
      },
    });
  }, "nomination");

/** A deleted nomination leaves no trace on the report card (it never happened). */
export const removeCandidateEvents = (candidateId: string) =>
  safely(() => db.personEvent.deleteMany({ where: { refType: "candidate", refId: candidateId } }), "remove");

/** A candidate’s status moved (حاضر، غایب، انصراف، …). */
export const recordCandidateStatus = (candidateId: string, status: string, actorId?: string | null) =>
  safely(async () => {
    const c = await db.assessmentCandidate.findUnique({
      where: { id: candidateId },
      select: { personId: true, center: { select: { title: true } } },
    });
    if (!c) return;
    await db.personEvent.create({
      data: {
        personId: c.personId,
        kind: "center_status",
        occurredAt: new Date(),
        title: `${candidateStatusOf(status).label} در کانون «${c.center.title}»`,
        refType: "candidate",
        refId: candidateId,
        actorId: actorId ?? null,
      },
    });
  }, "status");

/** Finalized or reopened result (confidential: scores only for assessment readers). */
export const recordResultEvent = (
  candidateId: string,
  kind: "result_finalized" | "result_reopened",
  actorId: string,
) =>
  safely(async () => {
    const c = await db.assessmentCandidate.findUnique({
      where: { id: candidateId },
      select: { personId: true, finalScore: true, recommendation: true, center: { select: { title: true } } },
    });
    if (!c) return;
    const finalized = kind === "result_finalized";
    await db.personEvent.create({
      data: {
        personId: c.personId,
        kind,
        occurredAt: new Date(),
        title: finalized
          ? `نتیجه‌ی کانون «${c.center.title}» نهایی شد`
          : `نتیجه‌ی کانون «${c.center.title}» برای اصلاح بازگشایی شد`,
        detail:
          finalized && c.finalScore !== null
            ? `نتیجه‌ی نهایی ${c.finalScore.toNumber()}${c.recommendation ? ` · ${recommendationOf(c.recommendation).label}` : ""}`
            : null,
        refType: "candidate",
        refId: candidateId,
        confidential: true,
        actorId,
      },
    });
  }, "result");

/** «ثبت‌نام در دوره …» for a new enrollment (D-907). */
export const recordEnrollmentEvents = (enrollmentIds: string[], actorId: string) =>
  safely(async () => {
    if (!enrollmentIds.length) return;
    const rows = await db.learningEnrollment.findMany({
      where: { id: { in: enrollmentIds } },
      select: {
        id: true,
        personId: true,
        run: { select: { title: true, startDate: true, course: { select: { title: true } } } },
      },
    });
    await db.personEvent.createMany({
      data: rows.map((e) => ({
        personId: e.personId,
        kind: "learning_enrolled",
        occurredAt: e.run.startDate ?? new Date(),
        title: `ثبت‌نام در دوره‌ی «${e.run.course.title}» (${e.run.title})`,
        refType: "enrollment",
        refId: e.id,
        actorId,
      })),
    });
  }, "enrolled");

/** Results of a finished run: one «پایان دوره» event per participant with a result (D-907). */
export const recordRunResultEvents = (runId: string, actorId: string) =>
  safely(async () => {
    const run = await db.learningRun.findUnique({
      where: { id: runId },
      select: {
        title: true,
        endDate: true,
        course: { select: { title: true } },
        enrollments: { where: { status: { in: ["passed", "failed"] } } },
      },
    });
    if (!run) return;
    await db.personEvent.createMany({
      data: run.enrollments.map((e) => ({
        personId: e.personId,
        kind: "learning_completed",
        occurredAt: run.endDate ?? new Date(),
        title: `${e.status === "passed" ? "قبولی" : "عدم قبولی"} در دوره‌ی «${run.course.title}» (${run.title})`,
        detail:
          [
            e.achievedPercent !== null && `نمره ${e.achievedPercent.toNumber()}٪`,
            e.earnedHours !== null && `${e.earnedHours.toNumber()} ساعت`,
          ]
            .filter(Boolean)
            .join(" · ") || null,
        refType: "enrollment",
        refId: e.id,
        actorId,
      })),
    });
  }, "completed");

/** Reopening a run's results withdraws their «پایان دوره» events. */
export const removeRunResultEvents = (enrollmentIds: string[]) =>
  safely(
    () =>
      db.personEvent.deleteMany({
        where: { refType: "enrollment", refId: { in: enrollmentIds }, kind: "learning_completed" },
      }),
    "reopened",
  );

/** A removed enrollment leaves no trace on the report card. */
export const removeEnrollmentEvents = (enrollmentId: string) =>
  safely(
    () => db.personEvent.deleteMany({ where: { refType: "enrollment", refId: enrollmentId } }),
    "unenrolled",
  );

/**
 * A person’s timeline, newest first. Without assessment access, confidential events keep their
 * title (that the person took part) but lose the detail (scores, recommendation).
 */
export async function personTimeline(personId: string, canSeeResults: boolean): Promise<PersonEventDto[]> {
  const rows = await db.personEvent.findMany({
    where: { personId },
    include: { actor: { select: { firstName: true, lastName: true } } },
    orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
  });
  return rows.map((r) => {
    const k = eventKindOf(r.kind);
    return {
      id: r.id,
      kind: k.value,
      kindLabel: k.label,
      tone: k.tone,
      occurredAt: isoDate(r.occurredAt)!,
      title: r.title,
      detail: r.confidential && !canSeeResults ? null : r.detail,
      confidential: r.confidential,
      actor: r.actor ? fullName(r.actor) : null,
      refType: r.refType,
      refId: r.refId,
    };
  });
}
