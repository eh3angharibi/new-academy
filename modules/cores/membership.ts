import "server-only";
import { isoDate, todayDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, notFound } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { fullName } from "@/lib/utils";
import { managementLevelLabel } from "@/modules/job-titles/levels";
import { coreCovers, defaultCoreTitle, membershipStatusOf, type MembershipStatus } from "./kinds";
import type { MembershipDto, MembershipValues } from "./schema";

const ENDED_NO_CERT = "پایان اعتبار، ابطال یا تغییر سطح گواهینامه";
const ENDED_LEVEL = "سطح گواهینامه با سطح هسته جور نیست";

/** The family's all-levels core, created on first need (D-1002). */
async function ensureFamilyCore(familyId: string) {
  const existing = await db.expertCore.findFirst({ where: { familyId, level: null }, select: { id: true } });
  if (existing) return;
  const family = await db.jobFamily.findUnique({ where: { id: familyId }, select: { name: true } });
  if (!family) return;
  await db.expertCore.create({ data: { familyId, level: null, title: defaultCoreTitle(family.name, null) } });
}

/**
 * Brings a person's memberships in a family's cores in line with their certificate (D-1013):
 * a valid certificate opens (or re-links) membership in every active core that covers its level;
 * memberships the certificate no longer supports are ended on `on`.
 */
export async function syncPersonCores(personId: string, familyId: string, on: Date) {
  const cert = await db.professionalCertificate.findFirst({
    where: { personId, familyId, status: "valid" },
    select: { id: true, level: true },
  });
  if (cert) await ensureFamilyCore(familyId);
  const cores = await db.expertCore.findMany({
    where: { familyId },
    select: {
      id: true,
      level: true,
      isActive: true,
      memberships: { where: { personId, status: { not: "ended" } }, select: { id: true } },
    },
  });
  for (const core of cores) {
    const open = core.memberships[0];
    const covered = !!cert && core.isActive && coreCovers(core.level, cert.level);
    if (covered && open) {
      await db.coreMembership.update({ where: { id: open.id }, data: { certificateId: cert.id } });
    } else if (covered) {
      await db.coreMembership.create({
        data: { coreId: core.id, personId, certificateId: cert.id, status: "active", joinedAt: on },
      });
    } else if (open && core.isActive) {
      await db.coreMembership.update({
        where: { id: open.id },
        data: { status: "ended", endedAt: on, endReason: cert ? ENDED_LEVEL : ENDED_NO_CERT },
      });
    }
  }
}

/** Same, never throwing: a core failure must not undo the certificate change (logged). */
export async function syncPersonCoresSafely(personId: string, familyId: string, on: Date) {
  try {
    await syncPersonCores(personId, familyId, on);
  } catch (e) {
    logger.error("cores.sync_failed", e);
  }
}

/** Re-syncs every person with a certificate in a core's family (after creating or editing the core). */
export async function syncCoreFamily(coreId: string) {
  const core = await db.expertCore.findUnique({ where: { id: coreId }, select: { familyId: true } });
  if (!core) throw notFound();
  const people = await db.professionalCertificate.findMany({
    where: { familyId: core.familyId },
    distinct: ["personId"],
    select: { personId: true },
  });
  const today = todayDate();
  for (const p of people) await syncPersonCores(p.personId, core.familyId, today);
  return people.length;
}

const include = {
  person: { select: { id: true, firstName: true, lastName: true } },
  certificate: { select: { id: true, number: true, level: true, status: true, expiresAt: true } },
} as const;

/** Memberships of a core (open first), with attendance and approved proposals in it. */
export async function listMemberships(coreId: string): Promise<MembershipDto[]> {
  const [rows, present, approved] = await Promise.all([
    db.coreMembership.findMany({
      where: { coreId },
      include,
      orderBy: [{ endedAt: { sort: "desc", nulls: "first" } }, { joinedAt: "asc" }],
    }),
    db.coreProgramAttendee.groupBy({
      by: ["personId"],
      where: { status: "present", program: { coreId, status: "held" } },
      _count: true,
    }),
    db.coreProposalAuthor.groupBy({
      by: ["personId"],
      where: { proposal: { coreId, status: "approved" } },
      _count: true,
    }),
  ]);
  const presentOf = new Map(present.map((p) => [p.personId, p._count]));
  const approvedOf = new Map(approved.map((p) => [p.personId, p._count]));
  const today = todayDate();
  return rows.map((m) => ({
    id: m.id,
    coreId: m.coreId,
    person: { id: m.person.id, fullName: fullName(m.person) },
    certificate: m.certificate
      ? {
          id: m.certificate.id,
          number: m.certificate.number,
          levelLabel: managementLevelLabel(m.certificate.level),
          expired:
            m.certificate.status === "valid" && !!m.certificate.expiresAt && m.certificate.expiresAt < today,
        }
      : null,
    status: m.status as MembershipStatus,
    statusLabel: membershipStatusOf(m.status).label,
    joinedAt: isoDate(m.joinedAt)!,
    endedAt: isoDate(m.endedAt),
    endReason: m.endReason,
    note: m.note,
    attended: presentOf.get(m.personId) ?? 0,
    approvedProposals: approvedOf.get(m.personId) ?? 0,
  }));
}

/** Suspend or re-activate an open membership (ended ones follow the certificate). */
export async function updateMembership(id: string, v: MembershipValues) {
  const m = await db.coreMembership.findUnique({ where: { id }, select: { status: true, coreId: true } });
  if (!m) throw notFound();
  if (m.status === "ended")
    throw badRequest("عضویت پایان‌یافته تغییر نمی‌کند؛ با گواهینامه‌ی معتبر دوباره باز می‌شود");
  await db.coreMembership.update({ where: { id }, data: { status: v.status, note: v.note } });
  return m.coreId;
}
