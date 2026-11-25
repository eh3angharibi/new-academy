import "server-only";
import { isoDate, todayDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { round } from "@/lib/normalize";
import { certStateOf, certState } from "@/modules/certificates/kinds";
import {
  attendeeStatusOf,
  membershipStatusOf,
  programKindOf,
  proposalKindOf,
  proposalStatusOf,
} from "@/modules/cores/kinds";
import { managementLevelLabel } from "@/modules/job-titles/levels";
import { learningTypeOf } from "@/modules/learning-courses/kinds";
import { enrollmentStatusOf } from "@/modules/learning-runs/kinds";
import { candidateStatusOf as successionStatusOf } from "@/modules/succession/kinds";
import type { ProfileRow } from "./schema";
import type { CourseSuggestion, LearningSection, OrganizingSection } from "./sections";

const num = (d: { toNumber(): number } | null | undefined) => (d == null ? null : d.toNumber());

/**
 * Learning on the report card (D-816): every enrollment with its result, totals, and active
 * catalogue courses that develop a competency of the latest profile with a gap (not yet passed).
 */
export async function learningSection(personId: string, profile: ProfileRow[]): Promise<LearningSection> {
  const rows = await db.learningEnrollment.findMany({
    where: { personId },
    include: { run: { include: { course: { select: { id: true, title: true, learningType: true } } } } },
    orderBy: [{ run: { startDate: { sort: "desc", nulls: "last" } } }, { createdAt: "desc" }],
  });
  const enrollments = rows.map((e) => {
    const s = enrollmentStatusOf(e.status);
    return {
      id: e.id,
      runId: e.runId,
      courseTitle: e.run.course.title,
      runLabel: e.run.code ? `${e.run.title} (${e.run.code})` : e.run.title,
      learningTypeLabel: learningTypeOf(e.run.course.learningType).label,
      startDate: isoDate(e.run.startDate),
      endDate: isoDate(e.run.endDate),
      statusLabel: s.label,
      statusTone: s.tone,
      attendancePercent: num(e.attendancePercent),
      achievedPercent: num(e.achievedPercent),
      earnedHours: num(e.earnedHours),
    };
  });
  const achieved = enrollments.map((e) => e.achievedPercent).filter((v): v is number => v !== null);
  const passedCourses = new Set(rows.filter((e) => e.status === "passed").map((e) => e.run.course.id));

  const gaps = new Map(
    profile
      .filter((p) => p.gap !== null && p.gap > 0)
      .map((p) => [p.competencyId, { name: p.name, gap: p.gap! }]),
  );
  let suggestions: CourseSuggestion[] = [];
  if (gaps.size) {
    const courses = await db.learningCourse.findMany({
      where: { isActive: true, competencies: { some: { competencyId: { in: [...gaps.keys()] } } } },
      include: { competencies: { select: { competencyId: true } } },
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    });
    suggestions = courses
      .filter((c) => !passedCourses.has(c.id))
      .map((c) => ({
        courseId: c.id,
        title: c.title,
        hours: c.durationHours.toNumber(),
        learningTypeLabel: learningTypeOf(c.learningType).label,
        gaps: c.competencies.flatMap((k) => (gaps.has(k.competencyId) ? [gaps.get(k.competencyId)!] : [])),
      }))
      .sort((a, b) => Math.max(...b.gaps.map((g) => g.gap)) - Math.max(...a.gaps.map((g) => g.gap)));
  }

  return {
    enrollments,
    totals: {
      courses: enrollments.length,
      passed: rows.filter((e) => e.status === "passed").length,
      inProgress: rows.filter((e) => e.status === "registered" || e.status === "in_progress").length,
      hours: round(
        enrollments.reduce((s, e) => s + (e.earnedHours ?? 0), 0),
        1,
      ),
      averageAchieved: achieved.length
        ? round(achieved.reduce((s, v) => s + v, 0) / achieved.length, 1)
        : null,
    },
    suggestions,
  };
}

/** Certificates, specialist cores (membership, programmes, proposals) and succession (D-816). */
export async function organizingSection(personId: string): Promise<OrganizingSection> {
  const today = isoDate(todayDate())!;
  const [certs, memberships, attended, authored, successions] = await Promise.all([
    db.professionalCertificate.findMany({
      where: { personId },
      include: { family: { select: { name: true } } },
      orderBy: [{ issuedAt: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }],
    }),
    db.coreMembership.findMany({
      where: { personId },
      include: { core: { select: { title: true } } },
      orderBy: { joinedAt: "desc" },
    }),
    db.coreProgramAttendee.findMany({
      where: { personId },
      include: { program: { include: { core: { select: { title: true } } } } },
      orderBy: { program: { heldOn: "desc" } },
    }),
    db.coreProposalAuthor.findMany({
      where: { personId },
      include: { proposal: { include: { core: { select: { title: true } } } } },
      orderBy: { proposal: { raisedOn: "desc" } },
    }),
    db.successionCandidate.findMany({
      where: { personId },
      include: { need: { include: { workPost: { include: { jobTitle: true, orgUnit: true } } } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const certificates = certs.map((c) => {
    const state = certStateOf(certState(c.status, isoDate(c.expiresAt), today));
    return {
      id: c.id,
      number: c.number,
      family: c.family.name,
      levelLabel: managementLevelLabel(c.level),
      stateLabel: state.label,
      stateTone: state.tone,
      issuedAt: isoDate(c.issuedAt),
      expiresAt: isoDate(c.expiresAt),
    };
  });

  return {
    certificates,
    memberships: memberships.map((m) => {
      const s = membershipStatusOf(m.status);
      return {
        id: m.id,
        core: m.core.title,
        statusLabel: s.label,
        statusTone: s.tone,
        joinedAt: isoDate(m.joinedAt)!,
        endedAt: isoDate(m.endedAt),
      };
    }),
    programs: attended.map((a) => ({
      id: a.programId,
      title: a.program.title,
      core: a.program.core.title,
      kindLabel: programKindOf(a.program.kind).label,
      heldOn: isoDate(a.program.heldOn)!,
      attendanceLabel: attendeeStatusOf(a.status).label,
      hours: num(a.program.hours),
    })),
    proposals: authored.map((a) => ({
      id: a.proposalId,
      title: a.proposal.title,
      core: a.proposal.core.title,
      kindLabel: proposalKindOf(a.proposal.kind).label,
      statusLabel: proposalStatusOf(a.proposal.status).label,
      raisedOn: isoDate(a.proposal.raisedOn)!,
    })),
    successions: successions.map((s) => {
      const st = successionStatusOf(s.status);
      const post = s.need.workPost;
      return {
        id: s.id,
        needId: s.needId,
        seat: `${post.jobTitle.name} — ${post.orgUnit.name}`,
        statusLabel: st.label,
        statusTone: st.tone,
        rankScore: num(s.rankScore),
        introducedAt: isoDate(s.introducedAt),
      };
    }),
    totals: {
      validCertificates: certificates.filter((c) => c.stateLabel === certStateOf("valid").label).length,
      programsAttended: attended.filter((a) => a.status === "present").length,
      approvedProposals: authored.filter((a) => a.proposal.status === "approved").length,
      successions: successions.length,
    },
  };
}
