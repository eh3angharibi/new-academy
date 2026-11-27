/** Deletes only DEMO-2026-11 records (legacy_id «DEMO-2026-11:», names/codes «DEMO-2026-11»), children first. */
import { app } from "../scenario/common";
import { LID, P } from "./data";
import { DEMO_VIEWER_MOBILE } from "./s4-organizing";

export async function removeDemo() {
  const db = await app();
  const mk = { startsWith: LID };
  const people = (await db.personProfile.findMany({ where: { legacyId: mk }, select: { id: true } })).map((p) => p.id);
  const posts = (await db.workPost.findMany({ where: { legacyId: mk }, select: { id: true } })).map((p) => p.id);

  // Personal panel: the demo message(s) and rating; the link goes with the person record.
  const viewer = await db.user.findUnique({ where: { mobile: DEMO_VIEWER_MOBILE }, select: { id: true } });
  await db.centerMessage.deleteMany({ where: { subject: { startsWith: P } } });
  if (viewer) await db.systemFeedback.deleteMany({ where: { userId: viewer.id, comment: { startsWith: P } } });

  await db.successionNeed.deleteMany({ where: { workPostId: { in: posts } } });
  const cores = await db.expertCore.findMany({ include: { memberships: { select: { personId: true } } } });
  const mine = cores.filter((c) => c.memberships.length && c.memberships.every((m) => people.includes(m.personId))).map((c) => c.id);
  await db.coreProposal.deleteMany({ where: { coreId: { in: mine } } });
  await db.coreProgram.deleteMany({ where: { coreId: { in: mine } } });
  await db.expertCore.deleteMany({ where: { id: { in: mine } } });
  await db.professionalCertificate.deleteMany({ where: { personId: { in: people } } });
  await db.governanceDecision.deleteMany({ where: { number: { startsWith: P } } });

  await db.developmentPlanItem.deleteMany({ where: { personId: { in: people } } });
  const runs = (await db.learningRun.findMany({ where: { legacyId: mk }, select: { id: true } })).map((r) => r.id);
  await db.learningEnrollment.deleteMany({ where: { runId: { in: runs } } });
  await db.learningRun.deleteMany({ where: { id: { in: runs } } });
  await db.learningPlan.deleteMany({ where: { title: { startsWith: P } } });
  await db.learningPath.deleteMany({ where: { name: { startsWith: P } } });
  await db.learningCourse.deleteMany({ where: { legacyId: mk } });

  const centres = (await db.assessmentCenter.findMany({ where: { legacyId: mk }, select: { id: true } })).map((c) => c.id);
  await db.assessmentCenterCost.deleteMany({ where: { centerId: { in: centres } } });
  await db.assessmentContractCenter.deleteMany({ where: { centerId: { in: centres } } });
  await db.assessmentContract.deleteMany({ where: { legacyId: mk } });
  await db.centerReview.deleteMany({ where: { centerId: { in: centres } } });
  await db.assessmentRating.deleteMany({ where: { candidate: { centerId: { in: centres } } } });
  await db.assessmentCandidate.deleteMany({ where: { centerId: { in: centres } } });
  await db.assessmentCenter.deleteMany({ where: { id: { in: centres } } });
  await db.assessmentTool.deleteMany({ where: { legacyId: mk } });
  await db.assessor.deleteMany({ where: { legacyId: mk } });
  await db.competencyModel.deleteMany({ where: { name: { startsWith: P } } });
  await db.competency.deleteMany({ where: { legacyId: mk } });

  await db.personJobAssignment.deleteMany({ where: { OR: [{ personId: { in: people } }, { workPostId: { in: posts } }] } });
  await db.personProfile.deleteMany({ where: { id: { in: people } } });
  await db.workPost.deleteMany({ where: { id: { in: posts } } });
  await db.orgUnit.deleteMany({ where: { legacyId: mk } });
}
