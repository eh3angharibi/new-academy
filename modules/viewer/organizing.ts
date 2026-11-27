import "server-only";
import { isoDate, todayDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { certEventKindOf, certState, certStateOf } from "@/modules/certificates/kinds";
import {
  attendeeStatusOf,
  membershipStatusOf,
  programKindOf,
  proposalKindOf,
  proposalStatusOf,
} from "@/modules/cores/kinds";
import { managementLevelLabel } from "@/modules/job-titles/levels";

/**
 * «ساماندهی و پایش من» (D-1711): the person's own certificates (with their history), core
 * memberships, attended programmes and authored proposals. Left out on purpose: succession
 * candidacies and ranks, council notes, decisions' internal text and other candidates — those
 * are decision-making data, not announcements to the person. Pending (not yet issued)
 * certificates are not shown either.
 */
export type MyCertificate = {
  id: string;
  number: string | null;
  family: string;
  levelLabel: string;
  state: string;
  stateLabel: string;
  stateTone: string;
  issuedAt: string | null;
  expiresAt: string | null;
  endedAt: string | null;
  /** A printable copy exists for issued, non-revoked certificates. */
  printable: boolean;
  events: { kind: string; kindLabel: string; kindTone: string; occurredAt: string; detail: string | null }[];
};

export type MyOrganizing = {
  certificates: MyCertificate[];
  memberships: {
    id: string;
    core: string;
    statusLabel: string;
    statusTone: string;
    joinedAt: string;
    endedAt: string | null;
  }[];
  programs: {
    id: string;
    title: string;
    core: string;
    kindLabel: string;
    heldOn: string;
    attendanceLabel: string;
    hours: number | null;
  }[];
  proposals: {
    id: string;
    title: string;
    core: string;
    kindLabel: string;
    statusLabel: string;
    raisedOn: string;
  }[];
};

export async function myOrganizing(personId: string): Promise<MyOrganizing> {
  const today = isoDate(todayDate())!;
  const [certs, memberships, attended, authored] = await Promise.all([
    db.professionalCertificate.findMany({
      where: { personId, status: { not: "pending" } },
      select: {
        id: true,
        number: true,
        level: true,
        status: true,
        issuedAt: true,
        expiresAt: true,
        endedAt: true,
        family: { select: { name: true } },
        events: { select: { kind: true, occurredAt: true, detail: true }, orderBy: { occurredAt: "desc" } },
      },
      orderBy: [{ issuedAt: "desc" }, { createdAt: "desc" }],
    }),
    db.coreMembership.findMany({
      where: { personId },
      select: { id: true, status: true, joinedAt: true, endedAt: true, core: { select: { title: true } } },
      orderBy: { joinedAt: "desc" },
    }),
    db.coreProgramAttendee.findMany({
      where: { personId },
      select: {
        status: true,
        program: {
          select: {
            id: true,
            title: true,
            kind: true,
            heldOn: true,
            hours: true,
            core: { select: { title: true } },
          },
        },
      },
      orderBy: { program: { heldOn: "desc" } },
    }),
    db.coreProposalAuthor.findMany({
      where: { personId },
      select: {
        proposal: {
          select: {
            id: true,
            title: true,
            kind: true,
            status: true,
            raisedOn: true,
            core: { select: { title: true } },
          },
        },
      },
      orderBy: { proposal: { raisedOn: "desc" } },
    }),
  ]);

  return {
    certificates: certs.map((c) => {
      const state = certStateOf(certState(c.status, isoDate(c.expiresAt), today));
      return {
        id: c.id,
        number: c.number,
        family: c.family.name,
        levelLabel: managementLevelLabel(c.level),
        state: state.value,
        stateLabel: state.label,
        stateTone: state.tone,
        issuedAt: isoDate(c.issuedAt),
        expiresAt: isoDate(c.expiresAt),
        endedAt: isoDate(c.endedAt),
        printable: state.value !== "revoked",
        events: c.events.map((e) => {
          const k = certEventKindOf(e.kind);
          return {
            kind: k.value,
            kindLabel: k.label,
            kindTone: k.tone,
            occurredAt: isoDate(e.occurredAt)!,
            detail: e.detail,
          };
        }),
      };
    }),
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
      id: a.program.id,
      title: a.program.title,
      core: a.program.core.title,
      kindLabel: programKindOf(a.program.kind).label,
      heldOn: isoDate(a.program.heldOn)!,
      attendanceLabel: attendeeStatusOf(a.status).label,
      hours: a.program.hours === null ? null : a.program.hours.toNumber(),
    })),
    proposals: authored.map((a) => ({
      id: a.proposal.id,
      title: a.proposal.title,
      core: a.proposal.core.title,
      kindLabel: proposalKindOf(a.proposal.kind).label,
      statusLabel: proposalStatusOf(a.proposal.status).label,
      raisedOn: isoDate(a.proposal.raisedOn)!,
    })),
  };
}

/** One of the person's own printable certificates (ownership in the query), or null. */
export async function myPrintableCertificate(personId: string, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const c = await db.professionalCertificate.findFirst({
    where: { id, personId, status: { notIn: ["pending", "revoked"] } },
    select: { id: true },
  });
  return c?.id ?? null;
}
