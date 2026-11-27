/**
 * TEST data for «سنجش و ارزیابی ← آموزش و توسعه» (gap → course, step 8c, D-913..D-918).
 * Dev/test DB only. Everything carries the prefix GAP-COURSE-TEST (names, codes, legacy_id), points
 * only at test records or read-only references (job families, a catalogue job title, the scale),
 * and is written through the same services and zod schemas as the admin forms.
 *
 *   npx tsx --require ./scripts/support/server-only-stub.cjs scripts/gap-course-test.ts           # create (re-creates)
 *   npx tsx --require ./scripts/support/server-only-stub.cjs scripts/gap-course-test.ts --remove  # delete only this data
 *
 * Profile of all three people (expected − consensus = gap, 0..100 scale, default 4-band scale):
 *   C25 مذاکره 70−45 = 25 · C20 برنامه‌ریزی 70−50 = 20 · C10 تحلیل مسئله 70−60 = 10 ·
 *   C00 کار تیمی 70−75 = −5 · gate سلامت روان (قبول) · descriptive شخصیت.
 * پرسیا محمدی gets the recommendation; روح‌اله کاظمی already passed the course; سکینه شیبه is enrolled.
 */
import "dotenv/config";
import { adminUser, app } from "./scenario/common";

const P = "GAP-COURSE-TEST";
const LID = `${P}:`;

async function assertSafeDb() {
  const url = new URL(process.env.DATABASE_URL ?? "");
  const local = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  if (process.env.NODE_ENV === "production" || !local) {
    throw new Error(`Refusing to write: DB host «${url.hostname}» / NODE_ENV «${process.env.NODE_ENV}» is not a local dev/test DB`);
  }
}

export async function removeGapTest() {
  const db = await app();
  const people = (await db.personProfile.findMany({ where: { legacyId: { startsWith: LID } }, select: { id: true } })).map((p) => p.id);
  const items = await db.developmentPlanItem.findMany({ where: { personId: { in: people } }, select: { id: true } });
  const runs = (await db.learningRun.findMany({ where: { legacyId: { startsWith: LID } }, select: { id: true } })).map((r) => r.id);
  const enr = await db.learningEnrollment.findMany({ where: { runId: { in: runs } }, select: { id: true } });
  await db.developmentPlanItem.deleteMany({ where: { id: { in: items.map((i) => i.id) } } });
  await db.personEvent.deleteMany({ where: { personId: { in: people } } });
  await db.learningEnrollment.deleteMany({ where: { id: { in: enr.map((e) => e.id) } } });
  await db.learningRun.deleteMany({ where: { id: { in: runs } } });
  await db.learningCourse.deleteMany({ where: { legacyId: { startsWith: LID } } });
  const centres = (await db.assessmentCenter.findMany({ where: { legacyId: { startsWith: LID } }, select: { id: true } })).map((c) => c.id);
  await db.centerReview.deleteMany({ where: { centerId: { in: centres } } });
  await db.assessmentRating.deleteMany({ where: { candidate: { centerId: { in: centres } } } });
  await db.assessmentCandidate.deleteMany({ where: { centerId: { in: centres } } });
  await db.assessmentCenter.deleteMany({ where: { id: { in: centres } } });
  await db.assessmentTool.deleteMany({ where: { legacyId: { startsWith: LID } } });
  await db.assessor.deleteMany({ where: { legacyId: { startsWith: LID } } });
  await db.competencyModel.deleteMany({ where: { name: { startsWith: P } } });
  await db.competency.deleteMany({ where: { legacyId: { startsWith: LID } } });
  await db.assignmentEntryPath.deleteMany({ where: { legacyId: { startsWith: LID } } });
  await db.personProfile.deleteMany({ where: { id: { in: people } } });
}

const COMPS = [
  { key: "c25", name: `${P} — اصول و فنون مذاکره`, category: "general", scoring: "scored", expected: 70, consensus: 45 },
  { key: "c20", name: `${P} — برنامه‌ریزی و سازماندهی`, category: "general", scoring: "scored", expected: 70, consensus: 50 },
  { key: "c10", name: `${P} — تحلیل مسئله`, category: "general", scoring: "scored", expected: 70, consensus: 60 },
  { key: "c00", name: `${P} — کار تیمی`, category: "general", scoring: "scored", expected: 70, consensus: 75 },
  { key: "gate", name: `${P} — سلامت روان`, category: "psychological", scoring: "gate", expected: null, consensus: null },
  { key: "desc", name: `${P} — ارزیابی شخصیت`, category: "psychological", scoring: "descriptive", expected: null, consensus: null },
] as const;

async function create() {
  const db = await app();
  const user = await adminUser();
  const out = (s: string) => console.log(s);
  const { entryPathSchema } = await import("../modules/entry-paths/schema");
  const { entryPathService } = await import("../modules/entry-paths/service");
  const { personSchema } = await import("../modules/people/schema");
  const { personService } = await import("../modules/people/service");
  const { competencySchema } = await import("../modules/competencies/schema");
  const { competencyService } = await import("../modules/competencies/service");
  const { competencyModelSchema, modelStatusActionSchema } = await import("../modules/competency-models/schema");
  const { competencyModelService } = await import("../modules/competency-models/service");
  const { changeModelStatus } = await import("../modules/competency-models/workflow");
  const { assessorSchema } = await import("../modules/assessors/schema");
  const { assessorService } = await import("../modules/assessors/service");
  const { assessmentToolSchema } = await import("../modules/assessment-tools/schema");
  const { assessmentToolService } = await import("../modules/assessment-tools/service");
  const C = await import("../modules/assessment-centers/schema");
  const { centerService, saveTeam, saveExercises } = await import("../modules/assessment-centers/service");
  const { candidateSchema } = await import("../modules/assessment-candidates/schema");
  const { candidateService } = await import("../modules/assessment-candidates/service");
  const { ratingSheetSchema, integrationSchema } = await import("../modules/assessment-ratings/schema");
  const { getSheet, saveSheet } = await import("../modules/assessment-ratings/service");
  const { saveIntegration } = await import("../modules/assessment-ratings/integration");
  const { learningCourseSchema } = await import("../modules/learning-courses/schema");
  const { learningCourseService } = await import("../modules/learning-courses/service");
  const R = await import("../modules/learning-runs/schema");
  const { runService, saveSessions, getRunDto } = await import("../modules/learning-runs/service");
  const E = await import("../modules/learning-runs/enrollments");
  const { gapNeeds, createPlanItem } = await import("../modules/development-plans/service");
  const { createPlanItemSchema } = await import("../modules/development-plans/schema");

  // Read-only references: job families and one catalogue title (family «توسعه منابع انسانی», level 2).
  const hr = await db.jobFamily.findFirstOrThrow({ where: { name: "توسعه منابع انسانی" } });
  const finance = await db.jobFamily.findFirstOrThrow({ where: { name: "مالی" } });
  // A catalogue title (not one of another test scenario's `scn:` titles).
  const target = await db.jobTitle.findFirstOrThrow({
    where: { familyId: hr.id, level: 2, isActive: true, NOT: { legacyId: { startsWith: "scn:" } }, name: { not: { contains: "(تستی)" } } },
    orderBy: { name: "asc" },
  });

  // 1) A test entry path, so the test model applies only to this test centre (never to real ones).
  const path = await entryPathService.create(user, entryPathSchema.parse({
    name: `${P} — مسیر آزمایشی اتصال گپ و آموزش`, code: "GCT-PATH", kind: "appointment", status: "running",
    description: "فقط برای داده‌ی آزمایشی GAP-COURSE-TEST", familyIds: [hr.id], levels: [2],
  }));
  await db.assignmentEntryPath.update({ where: { id: path.id }, data: { legacyId: `${LID}path` } });

  // 2) People (no national id / mobile; marked in last name, tenure note and legacy id).
  const people: Record<string, string> = {};
  for (const [key, first, last] of [["parsia", "پرسیا", "محمدی"], ["rouhollah", "روح‌اله", "کاظمی"], ["sakineh", "سکینه", "شیبه"]] as const) {
    const r = await personService.create(user, personSchema.parse({
      firstName: first, lastName: `${last} (آزمایشی)`, tenureNote: `${P} — پرونده‌ی آزمایشی اتصال گپ و آموزش`, employmentStatus: "employed",
    }));
    await db.personProfile.update({ where: { id: r.id }, data: { legacyId: `${LID}person-${key}` } });
    people[key] = r.id;
  }

  // 3) Competencies + an approved model for the test path × HR × level 2.
  const comp: Record<string, string> = {};
  for (const [i, c] of COMPS.entries()) {
    const r = await competencyService.create(user, competencySchema.parse({
      name: c.name, code: `GCT-${c.key.toUpperCase()}`, category: c.category, scoring: c.scoring, sortOrder: 900 + i,
      description: `${P}`, indicators: [{ text: "شاخص آزمایشی" }],
    }));
    await db.competency.update({ where: { id: r.id }, data: { legacyId: `${LID}comp-${c.key}` } });
    comp[c.key] = r.id;
  }
  const model = await competencyModelService.create(user, competencyModelSchema.parse({
    name: `${P} — مدل آزمایشی توسعه منابع انسانی (میانی)`, familyId: hr.id, levels: [2], entryPathId: path.id,
    items: COMPS.map((c) => ({ competencyId: comp[c.key], expectedScore: c.expected, weight: 1, isRequired: true })),
  }));
  await changeModelStatus(model.id, modelStatusActionSchema.parse({ action: "approve", approvedAt: "1405/08/01", approvalRef: P }));

  // 4) Assessor, tools, centre (planned → running → integration → closed), three finalized results.
  const assessor = await assessorService.create(user, assessorSchema.parse({
    firstName: "ارزیاب", lastName: `${P}`, expertise: ["general", "psychological"], psychApprovedAt: "1405/01/01",
  }));
  await db.assessor.update({ where: { id: assessor.id }, data: { legacyId: `${LID}assessor` } });
  const tools: Record<string, string> = {};
  for (const [key, method, keys] of [["case", "case_study", ["c25", "c20", "c10", "c00"]], ["psych", "test", ["gate", "desc"]]] as const) {
    const r = await assessmentToolService.create(user, assessmentToolSchema.parse({
      name: `${P} — ${key === "case" ? "موردکاوی" : "آزمون روانشناختی"}`, method, competencyIds: keys.map((k) => comp[k]),
    }));
    await db.assessmentTool.update({ where: { id: r.id }, data: { legacyId: `${LID}tool-${key}` } });
    tools[key] = r.id;
  }
  const centerInput = {
    code: `${P}-01`, title: `${P} — کانون آزمایشی`, entryPathId: path.id, startDate: "1405/08/10", endDate: "1405/08/10",
    status: "planned", centerWeight: 60, psychologyWeight: 40, description: P,
  };
  const center = await centerService.create(user, C.centerSchema.parse(centerInput));
  await db.assessmentCenter.update({ where: { id: center.id }, data: { legacyId: `${LID}centre` } });
  await saveTeam(center.id, C.teamSchema.parse({ members: [{ assessorId: assessor.id, role: "lead" }] }));
  await saveExercises(center.id, C.exercisesSchema.parse({
    exercises: [
      { toolId: tools.case, sessionDate: "1405/08/10", competencyIds: ["c25", "c20", "c10", "c00"].map((k) => comp[k]) },
      { toolId: tools.psych, sessionDate: "1405/08/10", competencyIds: ["gate", "desc"].map((k) => comp[k]) },
    ],
  }));
  const cands: Record<string, string> = {};
  for (const key of Object.keys(people)) {
    const input = {
      centerId: center.id, personId: people[key], targetJobTitleId: target.id, nominationLetterNo: `${P}-${key}`,
      nominationLetterDate: "1405/08/01", status: "present", assessors: [{ assessorId: assessor.id }],
    };
    const r = await candidateService.create(user, candidateSchema.parse(input));
    await db.assessmentCandidate.update({ where: { id: r.id }, data: { legacyId: `${LID}cand-${key}` } });
    cands[key] = r.id;
  }
  centerInput.status = "running";
  await centerService.update(user, center.id, C.centerSchema.parse(centerInput));
  const byId = new Map(COMPS.map((c) => [comp[c.key]!, c]));
  for (const id of Object.values(cands)) {
    const sheet = await getSheet(id, assessor.id);
    await saveSheet(id, assessor.id, ratingSheetSchema.parse({
      ratings: sheet.exercises.flatMap((e) => e.competencies.map((k) => {
        const c = byId.get(k.id)!;
        return {
          exerciseId: e.id, competencyId: k.id,
          score: c.scoring === "scored" ? c.consensus : null,
          passed: c.scoring === "gate" ? true : null,
          evidence: `${P} — رفتار مشاهده‌شده`,
        };
      })),
    }));
  }
  centerInput.status = "integration";
  await centerService.update(user, center.id, C.centerSchema.parse(centerInput));
  for (const id of Object.values(cands)) {
    await saveIntegration(id, integrationSchema.parse({
      items: COMPS.map((c) => ({
        competencyId: comp[c.key], consensusScore: c.consensus,
        passed: c.scoring === "gate" ? true : null, note: c.scoring === "descriptive" ? `${P} — توصیف آزمایشی` : null,
      })),
      developabilityScore: 70, recommendation: "develop", strengths: "کار تیمی", developmentAreas: "مذاکره",
      finalize: true,
    }), user);
  }
  centerInput.status = "closed";
  await centerService.update(user, center.id, C.centerSchema.parse(centerInput));

  // 5) Catalogue: the fitting course + control courses.
  const course = async (key: string, title: string, isActive: boolean, familyIds: string[], levels: number[], targets: [string, number][]) => {
    const r = await learningCourseService.create(user, learningCourseSchema.parse({
      title: `${P} — ${title}`, code: `GCT-${key.toUpperCase()}`, learningType: "interactive", delivery: "in_person", durationHours: 8,
      passThreshold: 60, minGap: 20, familyIds, levels, isActive, description: P,
      competencies: targets.map(([k, t]) => ({ competencyId: comp[k], targetScore: t, weight: 1 })),
      criteria: [{ label: "حضور", weight: 40, source: "attendance" }, { label: "آزمون", weight: 60, source: "manual" }],
    }));
    await db.learningCourse.update({ where: { id: r.id }, data: { legacyId: `${LID}course-${key}` } });
    return r.id;
  };
  const courses = {
    fit: await course("fit", "مذاکره‌ی کاربردی (متناسب)", true, [hr.id], [2], [["c25", 65]]),
    inactive: await course("inactive", "مذاکره (غیرفعال)", false, [hr.id], [2], [["c25", 65]]),
    unrelated: await course("unrelated", "کار تیمی (شایستگی نامرتبط)", true, [hr.id], [2], [["c00", 85]]),
    audience: await course("audience", "مذاکره برای گروه مالی ارشد (مخاطب نامتناسب)", true, [finance.id], [1], [["c25", 65]]),
    boundary: await course("boundary", "برنامه‌ریزی و تحلیل (کنترل آستانه)", true, [hr.id], [2], [["c20", 65], ["c10", 80]]),
    gate: await course("gate", "سلامت روان و شخصیت (دروازه/توصیفی)", true, [hr.id], [2], [["gate", 80], ["desc", 80]]),
  };

  // 6) روح‌اله کاظمی passed the fitting course (finished run); سکینه شیبه is enrolled in an open run.
  const run = async (key: string, title: string, finish: boolean, personId: string) => {
    const r = await runService.create(user, R.runSchema.parse({
      courseId: courses.fit, code: `GCT-RUN-${key.toUpperCase()}`, title: `${P} — ${title}`, delivery: "in_person",
      startDate: "1405/08/15", endDate: "1405/08/15", status: finish ? "running" : "enrolling",
    }));
    await db.learningRun.update({ where: { id: r.id }, data: { legacyId: `${LID}run-${key}` } });
    await saveSessions(r.id, R.sessionsSchema.parse({ sessions: [{ sessionDate: "1405/08/15", hours: 8 }] }));
    await E.enrollPeople(r.id, R.enrollSchema.parse({ personIds: [personId], source: "direct" }), user);
    if (finish) {
      const dto = (await getRunDto(r.id))!;
      const [e] = await E.listEnrollments(r.id);
      await E.saveAttendance(r.id, R.attendanceSchema.parse({ cells: [{ enrollmentId: e!.id, sessionId: dto.sessions[0]!.id, status: "present" }] }));
      await E.saveScores(r.id, R.scoresSchema.parse({ cells: [{ enrollmentId: e!.id, key: "c2", value: 5 }] }));
      await E.finishRun(r.id, user);
    }
    return r.id;
  };
  const runPassed = await run("passed", "اجرای پایان‌یافته", true, people.rouhollah!);
  const runOpen = await run("open", "اجرای باز", false, people.sakineh!);

  // 7) Engine + IDP: only engine suggestions become «پیشنهادی» items (no approval, no enrolment).
  const itemIds: string[] = [];
  for (const [key, id] of Object.entries(people)) {
    const res = await gapNeeds(id);
    for (const n of res?.needs ?? []) {
      for (const s of n.suggestions) {
        const item = await createPlanItem(createPlanItemSchema.parse({
          personId: id, candidateId: res!.basis.id, competencyId: n.competencyId, courseId: s.courseId, note: `${P} — از موتور پیشنهاد`,
        }), user);
        itemIds.push(`${key}: ${(item as { id: string }).id}`);
      }
    }
  }

  out(`\nIDS ${JSON.stringify({ path: path.id, model: model.id, centre: center.id, assessor: assessor.id, people, cands, courses, runPassed, runOpen, itemIds, target: { id: target.id, name: target.name } }, null, 1)}`);
}

async function main() {
  await assertSafeDb();
  await removeGapTest();
  if (process.argv.includes("--remove")) return console.log("removed");
  await create();
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => (await app()).$disconnect());
