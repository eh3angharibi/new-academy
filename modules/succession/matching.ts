import "server-only";
import { addDays, isoDate, todayDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { notFound } from "@/lib/errors";
import { fullName } from "@/lib/utils";
import { currentSeats } from "@/modules/assignments/service";
import { EXPIRING_DAYS } from "@/modules/certificates/kinds";
import { managementLevelLabel } from "@/modules/job-titles/levels";
import { CERT_FIT_LABELS } from "./kinds";
import { certificateFit, rank, type RankInput } from "./rules";
import type { MatchDto } from "./schema";

type RankData = Omit<RankInput, "targetPostId" | "targetLevel">;

/** What the ranking needs about each person: seat, latest assessment, learning, seat-level history. */
export async function rankData(personIds: string[]): Promise<Map<string, RankData>> {
  if (!personIds.length) return new Map();
  const [seats, results, learning, history] = await Promise.all([
    currentSeats(personIds),
    db.assessmentCandidate.findMany({
      where: { personId: { in: personIds }, finalizedAt: { not: null }, finalScore: { not: null } },
      select: { personId: true, finalScore: true },
      orderBy: { finalizedAt: "desc" },
    }),
    db.learningEnrollment.groupBy({
      by: ["personId"],
      where: { personId: { in: personIds } },
      _avg: { achievedPercent: true },
      _sum: { earnedHours: true },
    }),
    db.personJobAssignment.findMany({
      where: { personId: { in: personIds }, isPrimary: true },
      select: { personId: true, workPost: { select: { jobTitle: { select: { level: true } } } } },
      orderBy: { effectiveFrom: "asc" },
    }),
  ]);
  const out = new Map<string, RankData>();
  for (const id of personIds) {
    const seat = seats.get(id);
    const latest = results.find((r) => r.personId === id);
    const l = learning.find((r) => r.personId === id);
    out.set(id, {
      current: seat ? { workPostId: seat.workPostId, level: seat.level } : null,
      assessmentScore: latest?.finalScore == null ? null : Number(latest.finalScore),
      learning: {
        averageScore: l?._avg.achievedPercent == null ? null : Number(l._avg.achievedPercent),
        hours: Number(l?._sum.earnedHours ?? 0),
      },
      levelHistory: history.filter((h) => h.personId === id).map((h) => h.workPost.jobTitle.level),
    });
  }
  return out;
}

/** The need's post as the matcher needs it. */
export async function needPost(needId: string) {
  const need = await db.successionNeed.findUnique({
    where: { id: needId },
    select: {
      workPost: { select: { id: true, jobTitle: { select: { familyId: true, level: true } } } },
      candidates: { select: { personId: true } },
    },
  });
  if (!need) throw notFound();
  return need;
}

/**
 * Certificate holders the system offers for a need (D-1017): a valid, unexpired certificate of the
 * post's family at the post's level or one level below; not already on the shortlist or in the post.
 * Ranked same-level first, then by SPEC rule 7.
 */
export async function matchNeed(needId: string): Promise<MatchDto[]> {
  const { workPost, candidates } = await needPost(needId);
  const level = workPost.jobTitle.level;
  const today = todayDate();
  const certs = await db.professionalCertificate.findMany({
    where: {
      status: "valid",
      familyId: workPost.jobTitle.familyId,
      level: { in: [level, level + 1] },
      expiresAt: { gte: today },
      personId: { notIn: candidates.map((c) => c.personId) },
    },
    include: { person: { select: { id: true, firstName: true, lastName: true } } },
  });
  const data = await rankData(certs.map((c) => c.personId));
  const seats = await currentSeats(certs.map((c) => c.personId));
  const seatPosts = await db.workPost.findMany({
    where: { id: { in: [...seats.values()].map((s) => s.workPostId) } },
    select: { id: true, isTarget: true, orgUnit: { select: { name: true } } },
  });
  const soon = addDays(today, EXPIRING_DAYS);
  const rows: MatchDto[] = [];
  for (const c of certs) {
    const fit = certificateFit(c.level, level);
    const d = data.get(c.personId)!;
    if (!fit || d.current?.workPostId === workPost.id) continue;
    const seat = seats.get(c.personId);
    const post = seatPosts.find((p) => p.id === seat?.workPostId);
    rows.push({
      person: { id: c.person.id, fullName: fullName(c.person) },
      certificate: {
        id: c.id,
        number: c.number,
        levelLabel: managementLevelLabel(c.level),
        expiresAt: isoDate(c.expiresAt),
        expiringSoon: !!c.expiresAt && c.expiresAt <= soon,
      },
      fit,
      fitLabel: CERT_FIT_LABELS[fit],
      currentSeat: seat ? `${seat.jobTitleName}${post ? ` — ${post.orgUnit.name}` : ""}` : null,
      inTargetSeat: !!post?.isTarget,
      rank: rank({ targetPostId: workPost.id, targetLevel: level, ...d }),
    });
  }
  return rows.sort((a, b) => (a.fit === b.fit ? b.rank.total - a.rank.total : a.fit === "same" ? -1 : 1));
}
