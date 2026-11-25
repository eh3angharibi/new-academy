import "server-only";
import { foldShare, type SharePart } from "@/components/charts/share";
import { isoDate, todayDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { fullName } from "@/lib/utils";
import { CERT_STATES, certState } from "@/modules/certificates/kinds";
import { PROPOSAL_STATUSES } from "@/modules/cores/kinds";
import { eventKindOf } from "@/modules/person-events/kinds";
import { NEED_STATUSES } from "@/modules/succession/kinds";

export type OrganizingSection = {
  /** Valid certificates per job family, split by level (1..3). */
  byFamily: { label: string; levels: number[] }[];
  states: SharePart[];
  needs: SharePart[];
  proposals: SharePart[];
  cores: { active: number; members: number };
};

const LEVELS = [1, 2, 3];

export async function organizingSection(): Promise<OrganizingSection> {
  const today = isoDate(todayDate())!;
  const [certs, needs, proposals, cores, members] = await Promise.all([
    db.professionalCertificate.findMany({
      select: { status: true, expiresAt: true, level: true, family: { select: { name: true } } },
    }),
    db.successionNeed.groupBy({ by: ["status"], _count: { _all: true } }),
    db.coreProposal.groupBy({ by: ["status"], _count: { _all: true } }),
    db.expertCore.count({ where: { isActive: true } }),
    db.coreMembership.count({ where: { status: "active", core: { isActive: true } } }),
  ]);

  const stateCount = new Map<string, number>();
  const family = new Map<string, number[]>();
  for (const c of certs) {
    const s = certState(c.status, isoDate(c.expiresAt), today);
    stateCount.set(s, (stateCount.get(s) ?? 0) + 1);
    if (s !== "valid") continue;
    const row = family.get(c.family.name) ?? LEVELS.map(() => 0);
    const i = LEVELS.indexOf(c.level);
    if (i >= 0) row[i]!++;
    family.set(c.family.name, row);
  }
  const byFamily = [...family]
    .map(([label, levels]) => ({ label, levels }))
    .sort((a, b) => b.levels.reduce((x, y) => x + y, 0) - a.levels.reduce((x, y) => x + y, 0))
    .slice(0, 10);

  const counted = (rows: { status: string; _count: { _all: number } }[]) =>
    new Map(rows.map((r) => [r.status, r._count._all]));
  const needCount = counted(needs);
  const proposalCount = counted(proposals);
  return {
    byFamily,
    states: foldShare(
      CERT_STATES.map((s) => ({ key: s.value, label: s.label, value: stateCount.get(s.value) ?? 0 })),
    ),
    needs: NEED_STATUSES.map((s) => ({ key: s.value, label: s.label, value: needCount.get(s.value) ?? 0 })),
    proposals: PROPOSAL_STATUSES.map((s) => ({
      key: s.value,
      label: s.label,
      value: proposalCount.get(s.value) ?? 0,
    })),
    cores: { active: cores, members },
  };
}

export type ActivityRow = {
  id: string;
  personId: string;
  person: string;
  title: string;
  kind: string;
  at: Date;
};

/** The latest person events (career, assessment, learning, certificates) across the system. */
export async function recentActivity(take = 8): Promise<ActivityRow[]> {
  const rows = await db.personEvent.findMany({
    where: { occurredAt: { lte: new Date() } },
    orderBy: { occurredAt: "desc" },
    take,
    select: {
      id: true,
      kind: true,
      title: true,
      occurredAt: true,
      personId: true,
      person: { select: { firstName: true, lastName: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    personId: r.personId,
    person: fullName(r.person),
    title: r.title,
    kind: eventKindOf(r.kind).label,
    at: r.occurredAt,
  }));
}
