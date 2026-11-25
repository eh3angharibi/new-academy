import "server-only";
import { isoDate, todayDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { fullName } from "@/lib/utils";
import { currentSeats } from "@/modules/assignments/service";
import { managementLevelLabel } from "@/modules/job-titles/levels";
import { placementOf, PLACEMENTS, type Placement } from "./kinds";
import type { HolderRow } from "./schema";

/**
 * Where every holder of a valid, unexpired certificate sits today (report to the policy council,
 * DOMAIN 7-3, D-1019): a target post of the certificate's family, another managerial post of the
 * family, a seat elsewhere, or no seat.
 */
export async function holderPlacements(): Promise<{ rows: HolderRow[]; summary: Record<Placement, number> }> {
  const today = todayDate();
  const certs = await db.professionalCertificate.findMany({
    where: { status: "valid", expiresAt: { gte: today } },
    include: {
      person: { select: { id: true, firstName: true, lastName: true } },
      family: { select: { name: true } },
    },
    orderBy: [{ family: { name: "asc" } }, { level: "asc" }],
  });
  const personIds = [...new Set(certs.map((c) => c.personId))];
  const [seats, shortlists] = await Promise.all([
    currentSeats(personIds),
    db.successionCandidate.groupBy({
      by: ["personId"],
      where: {
        personId: { in: personIds },
        status: { in: ["eligible", "introduced", "reviewing"] },
        need: { status: { in: ["open", "reviewing"] } },
      },
      _count: true,
    }),
  ]);
  const posts = await db.workPost.findMany({
    where: { id: { in: [...seats.values()].map((s) => s.workPostId) } },
    select: { id: true, isTarget: true, orgUnit: { select: { name: true } } },
  });
  const summary = Object.fromEntries(PLACEMENTS.map((p) => [p.value, 0])) as Record<Placement, number>;
  const rows = certs.map((c): HolderRow => {
    const seat = seats.get(c.personId);
    const post = posts.find((p) => p.id === seat?.workPostId);
    const placement: Placement = !seat
      ? "none"
      : seat.familyId !== c.familyId
        ? "other"
        : post?.isTarget && seat.level <= 3
          ? "target"
          : "family";
    summary[placement]++;
    return {
      certificateId: c.id,
      number: c.number,
      person: { id: c.person.id, fullName: fullName(c.person) },
      family: c.family.name,
      levelLabel: managementLevelLabel(c.level),
      expiresAt: isoDate(c.expiresAt),
      seat: seat ? `${seat.jobTitleName}${post ? ` — ${post.orgUnit.name}` : ""}` : null,
      placement,
      placementLabel: placementOf(placement).label,
      openShortlists: shortlists.find((s) => s.personId === c.personId)?._count ?? 0,
    };
  });
  return { rows, summary };
}
