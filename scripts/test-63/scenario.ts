import assert from "node:assert/strict";
import { db } from "@/lib/db";
import { searchKey } from "@/lib/normalize";
import type { CurrentUser } from "@/lib/auth/session";
import { demoUser } from "../seed-data/demo-users";
import { centers, people, TAG, type Ids } from "./data";
import { organization } from "./organization";
import { setupAssessment, center } from "./assessment";
import { learning } from "./learning";
import { finance, organizing } from "./organizing";
import { panel, uploadSamples } from "./panel";
import { centreFinanceDto } from "@/modules/assessment-finance/costs";
import { getCertificateDto } from "@/modules/certificates/service";
import { getSheet } from "@/modules/assessment-ratings/service";
import { contentViewer, myContentFiles } from "@/modules/shared-content/viewer";
import { getStorage } from "@/lib/storage";

export async function demoAdmin(): Promise<CurrentUser> {
  const admin = await db.user.findFirstOrThrow({
    where: {
      mobile: demoUser("super_admin").mobile,
      roleSlug: "super_admin",
      isActive: true,
      role: { isSuper: true, isActive: true },
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      mobile: true,
      role: { select: { slug: true, name: true, isSuper: true } },
    },
  });
  return {
    ...admin,
    fullName: admin.firstName + " " + admin.lastName,
    permissions: new Set<string>(),
    panels: [],
  };
}
export async function seed(files: string[]) {
  const ids: Ids = {};
  const user = await demoAdmin();
  const assessor = await db.user.findFirstOrThrow({
    where: { mobile: demoUser("assessor").mobile, roleSlug: "assessor", isActive: true, assessor: null },
  });
  ids.assessorUser = assessor.id;
  assert.equal(await db.learningPlan.count({ where: { year: 1405 } }), 0, "Protect the current annual plan");
  assert.equal(await db.personProfile.count({ where: { legacyId: { startsWith: TAG } } }), 0);
  await uploadSamples(ids, user, files);
  await organization(ids, user);
  console.log("Structure + tags OK");
  await setupAssessment(ids, user);
  for (const c of centers) {
    if (c.code === "H2") {
      await learning(ids, user);
      console.log("Learning OK");
    }
    await center(ids, user, c);
    console.log(c.code, "OK");
  }
  await finance(ids, user);
  await organizing(ids, user);
  await panel(ids, user);
  return ids;
}

export async function verify(ids: Ids) {
  const personIds = people.map((k) => ids[k]);
  const tag = await db.behaviorTag.findUniqueOrThrow({
    where: { id: ids.tag, name: TAG, nameKey: searchKey(TAG), isActive: true },
    select: { assignments: { select: { personId: true } } },
  });
  assert.deepEqual(tag.assignments.map((a) => a.personId).sort(), [...personIds].sort());
  await db.sharedContent.findUniqueOrThrow({
    where: { id: ids.book, tags: { has: TAG } },
    select: { id: true },
  });
  const profiles = await db.personProfile.findMany({
    where: { id: { in: personIds } },
    include: { county: true, assignments: { where: { isPrimary: true, effectiveTo: null } } },
  });
  assert(
    profiles.every(
      (p) => p.assignments.length === 1 && p.county?.parentId === p.provinceId && p.lastName.includes(TAG),
    ),
  );
  const candidates = await db.assessmentCandidate.findMany({
    where: { centerId: { in: centers.map((c) => ids[c.code]) } },
    include: { _count: { select: { ratings: true, profile: true } } },
  });
  assert.equal(candidates.length, 22);
  const results = candidates.filter((c) => c.finalizedAt);
  assert.equal(results.length, 17);
  if (process.argv.includes("--documents")) {
    const uploads = await db.uploadArtifact.findMany({
      where: { originalName: { startsWith: TAG } },
      select: { id: true, fileId: true, size: true },
    });
    const expected = new Set([
      ...profiles.map((p) => p.resumeId),
      ...results.map((c) => c.detailedReportFileId),
      ids.contractPdf,
      ids.guide,
    ]);
    assert(!expected.has(null) && expected.size === 33);
    for (const id of expected) {
      const file = uploads.find((u) => u.id === id);
      assert(file && (await getStorage().get(file.fileId))?.length === file.size);
    }
  }
  assert(results.every((c) => c.competencyModelId && c._count.ratings === 19 && c._count.profile === 8));
  const hero = results
    .filter((c) => c.personId === ids.nastaran)
    .sort((a, b) => a.finalizedAt!.getTime() - b.finalizedAt!.getTime());
  assert.deepEqual(
    hero.map((c) => Number(c.finalScore)),
    [62.87, 83.87],
  );
  assert.equal(hero[1].detailedReportFileId, ids.report);
  assert((await getSheet(ids["F2:roya"], ids.lead)).editable);
  const items = await db.developmentPlanItem.findMany({
    where: { personId: { in: personIds } },
    include: { enrollment: true },
  });
  assert.deepEqual(
    items
      .filter((i) => i.personId === ids.saman)
      .map((i) => i.status)
      .sort(),
    ["done", "in_progress", "proposed"],
  );
  const done = items.filter((i) => i.personId === ids.nastaran && i.status === "done");
  assert.equal(
    done.reduce((n, i) => n + Number(i.enrollment?.earnedHours), 0),
    20,
  );
  for (const [key, id] of Object.entries(ids)) {
    if (key.startsWith("cert:")) {
      const cert = await getCertificateDto(id);
      assert(cert?.status === "valid" && cert.checks.every((c) => c.ok) && !cert.overrideReason);
    }
  }
  const appointment = await db.successionCandidate.findFirstOrThrow({
    where: { assignmentId: ids.placement, status: "selected", personId: ids.nastaran },
    include: { assignment: true, need: true },
  });
  assert(
    appointment.need.decisionId &&
      appointment.assignment?.centerApproved &&
      appointment.need.workPostId === appointment.assignment.workPostId,
  );
  let costs = 0;
  for (const k of ["H1", "F1", "H2"]) {
    const finance = await centreFinanceDto(ids[k]);
    const total = finance.totals[0];
    assert.equal(total.allocated, total.costs);
    costs += total.costs;
  }
  assert.equal(costs, 954000000);
  assert.equal((await myContentFiles(await contentViewer(ids.nastaran), ids.book))?.fileId, ids.guide);
  assert.equal(await myContentFiles(await contentViewer(null), ids.book), null);
  for (const k of ["nastaran", "saman"]) {
    const account = await db.user.findFirstOrThrow({
      where: { id: ids["viewer:" + k], personProfile: { id: ids[k] }, roleSlug: "viewer", isActive: true },
    });
    assert.equal(await db.systemFeedback.count({ where: { userId: account.id } }), 1);
  }
  for (const id of [ids.guide, ids.report, ids.contractPdf, ids.resume]) {
    const upload = await db.uploadArtifact.findUniqueOrThrow({ where: { id } });
    const bytes = await getStorage().get(upload.fileId);
    assert(bytes?.length === upload.size && bytes.subarray(0, 5).toString() === "%PDF-");
  }
  console.log({ profiles: profiles.length, results: results.length, developmentItems: items.length, costs });
}
