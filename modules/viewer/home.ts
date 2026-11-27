import "server-only";
import { isoDate, todayDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { candidateStatusOf } from "@/modules/assessment-centers/kinds";
import { currentSeats } from "@/modules/assignments/service";
import { certState, certStateOf } from "@/modules/certificates/kinds";
import { managementLevelLabel } from "@/modules/job-titles/levels";
import { unreadMessageCount } from "@/modules/center-messages/service";

/** The home summary of the personal panel: only facts that exist, nothing estimated (D-1702). */
export type MyHome = {
  seat: { jobTitle: string; levelLabel: string } | null;
  assessment: { center: string; statusLabel: string; statusTone: string; finalizedAt: string | null } | null;
  courses: { open: number; upcoming: number };
  certificate: {
    number: string | null;
    family: string;
    stateLabel: string;
    stateTone: string;
    expiresAt: string | null;
  } | null;
  unreadReplies: number;
};

export async function myHome(userId: string, personId: string | null): Promise<MyHome> {
  const unreadReplies = await unreadMessageCount(userId);
  if (!personId)
    return {
      seat: null,
      assessment: null,
      courses: { open: 0, upcoming: 0 },
      certificate: null,
      unreadReplies,
    };
  const today = todayDate();
  const [seats, candidate, open, upcoming, cert] = await Promise.all([
    currentSeats([personId]),
    db.assessmentCandidate.findFirst({
      where: { personId },
      select: { status: true, finalizedAt: true, center: { select: { title: true } } },
      orderBy: [{ createdAt: "desc" }],
    }),
    db.learningEnrollment.count({
      where: {
        personId,
        status: { in: ["registered", "in_progress"] },
        run: {
          status: { in: ["enrolling", "running", "planned"] },
          OR: [{ startDate: null }, { startDate: { lte: today } }],
        },
      },
    }),
    db.learningEnrollment.count({
      where: {
        personId,
        status: "registered",
        run: { status: { not: "cancelled" }, startDate: { gt: today } },
      },
    }),
    db.professionalCertificate.findFirst({
      where: { personId, status: { notIn: ["pending"] } },
      select: { number: true, status: true, expiresAt: true, family: { select: { name: true } } },
      orderBy: [{ issuedAt: "desc" }],
    }),
  ]);
  const seat = seats.get(personId);
  const s = candidate ? candidateStatusOf(candidate.status) : null;
  const cs = cert ? certStateOf(certState(cert.status, isoDate(cert.expiresAt), isoDate(today)!)) : null;
  return {
    seat: seat ? { jobTitle: seat.jobTitleName, levelLabel: managementLevelLabel(seat.level) } : null,
    assessment:
      candidate && s
        ? {
            center: candidate.center.title,
            statusLabel: s.label,
            statusTone: s.tone,
            finalizedAt:
              candidate.status === "finalized" ? (candidate.finalizedAt?.toISOString() ?? null) : null,
          }
        : null,
    courses: { open, upcoming },
    certificate:
      cert && cs
        ? {
            number: cert.number,
            family: cert.family.name,
            stateLabel: cs.label,
            stateTone: cs.tone,
            expiresAt: isoDate(cert.expiresAt),
          }
        : null,
    unreadReplies,
  };
}
