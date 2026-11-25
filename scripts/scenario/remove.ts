/** Deletes everything the scenario created (marker `scn:` / «(تستی)» / «SCN-»), children first. */
import { app, T, TAG } from "./common";

export async function removeScenario() {
  const db = await app();
  const scn = { startsWith: T };
  const people = (await db.personProfile.findMany({ where: { legacyId: scn }, select: { id: true } })).map((p) => p.id);
  const posts = (await db.workPost.findMany({ where: { legacyId: scn }, select: { id: true } })).map((p) => p.id);

  await db.successionNeed.deleteMany({ where: { workPostId: { in: posts } } });
  const cores = await db.expertCore.findMany({ include: { memberships: { select: { personId: true } } } });
  const mine = cores.filter((c) => c.memberships.length && c.memberships.every((m) => people.includes(m.personId))).map((c) => c.id);
  await db.coreProposal.deleteMany({ where: { coreId: { in: mine } } });
  await db.coreProgram.deleteMany({ where: { coreId: { in: mine } } });
  await db.expertCore.deleteMany({ where: { id: { in: mine } } });
  await db.professionalCertificate.deleteMany({ where: { personId: { in: people } } });
  await db.governanceDecision.deleteMany({ where: { number: { startsWith: "SCN-" } } });

  const runs = (await db.learningRun.findMany({ where: { legacyId: scn }, select: { id: true } })).map((r) => r.id);
  await db.learningEnrollment.deleteMany({ where: { runId: { in: runs } } });
  await db.learningRun.deleteMany({ where: { id: { in: runs } } });
  await db.learningPlan.deleteMany({ where: { title: { contains: TAG } } });
  await db.learningPath.deleteMany({ where: { name: { contains: TAG } } });
  await db.learningCourse.deleteMany({ where: { legacyId: scn } });

  const centres = (await db.assessmentCenter.findMany({ where: { legacyId: scn }, select: { id: true } })).map((c) => c.id);
  await db.centerReview.deleteMany({ where: { centerId: { in: centres } } });
  await db.assessmentRating.deleteMany({ where: { candidate: { centerId: { in: centres } } } });
  await db.assessmentCandidate.deleteMany({ where: { centerId: { in: centres } } });
  await db.assessmentCenter.deleteMany({ where: { id: { in: centres } } });
  await db.assessmentTool.deleteMany({ where: { legacyId: scn } });
  await db.assessor.deleteMany({ where: { legacyId: scn } });
  await db.competencyModel.deleteMany({ where: { name: { contains: TAG } } });
  await db.competency.deleteMany({ where: { legacyId: scn } });

  await db.personJobAssignment.deleteMany({ where: { OR: [{ personId: { in: people } }, { workPostId: { in: posts } }] } });
  await db.personProfile.deleteMany({ where: { id: { in: people } } });
  await db.workPost.deleteMany({ where: { id: { in: posts } } });
  await db.jobTitle.deleteMany({ where: { legacyId: scn } });
  for (const k of ["department", "mehdi-division", "division"]) {
    await db.orgUnit.deleteMany({ where: { legacyId: `${T}unit-${k}` } });
  }
}
