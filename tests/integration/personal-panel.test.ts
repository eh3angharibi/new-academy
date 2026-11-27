import { beforeEach, describe, expect, it } from "vitest";
import {
  DELETE as unlinkRoute,
  GET as accountRoute,
  PUT as linkRoute,
} from "@/app/api/admin/hr/people/[id]/account/route";
import { POST as login } from "@/app/api/auth/login/route";
import { GET as licenseRoute } from "@/app/api/viewer/enrollments/[id]/license/route";
import { db } from "@/lib/db";
import { ownPersonId } from "@/modules/person-accounts/service";
import { myLearning } from "@/modules/viewer/learning";
import { myOrganizing, myPrintableCertificate } from "@/modules/viewer/organizing";
import { myAssessments } from "@/modules/viewer/report-card";
import { call, createUser, freshDb, TEST_PASSWORD } from "../support/api";

beforeEach(freshDb);

let n = 0;
const person = (extra: { mobile?: string | null; nationalId?: string | null; isActive?: boolean } = {}) => {
  n += 1;
  return db.personProfile.create({
    data: {
      firstName: "فرد",
      lastName: `آزمایشی ${n}`,
      mobile: extra.mobile ?? null,
      nationalId: extra.nationalId ?? null,
      isActive: extra.isActive ?? true,
    },
  });
};

/** A viewer whose account is linked to a fresh person record. */
async function linkedViewer() {
  const { user, cookie } = await createUser("viewer");
  const p = await person();
  await db.personProfile.update({ where: { id: p.id }, data: { userId: user.id } });
  return { user, cookie, personId: p.id };
}

const loginAs = (mobile: string) => call(login, { body: { mobile, password: TEST_PASSWORD } });

describe("account ↔ person link: automatic (D-1703)", () => {
  it("links on login when exactly one active record has the mobile, and audits it", async () => {
    const { user } = await createUser("viewer", { mobile: "09121230001" });
    const p = await person({ mobile: "09121230001" });
    expect((await loginAs("09121230001")).status).toBe(200);
    expect(await ownPersonId(user.id)).toBe(p.id);
    const log = await db.adminChangeLog.findFirstOrThrow({
      where: { resource: "person_account", resourceId: p.id },
    });
    expect(log.actorId).toBe(user.id);
  });

  it("links nothing on an ambiguous, missing, taken, inactive or national-id-mismatch match", async () => {
    // two records with the same mobile
    const a = await createUser("viewer", { mobile: "09121230002" });
    await person({ mobile: "09121230002" });
    await person({ mobile: "09121230002" });
    // no record
    const b = await createUser("viewer", { mobile: "09121230003" });
    // record already linked to another account
    const c = await createUser("viewer", { mobile: "09121230004" });
    const other = await createUser("viewer");
    const taken = await person({ mobile: "09121230004" });
    await db.personProfile.update({ where: { id: taken.id }, data: { userId: other.user.id } });
    // only an inactive record
    const d = await createUser("viewer", { mobile: "09121230005" });
    await person({ mobile: "09121230005", isActive: false });
    // national ids disagree
    const e = await createUser("viewer", { mobile: "09121230006" });
    await db.user.update({ where: { id: e.user.id }, data: { nationalId: "0012345678" } });
    await person({ mobile: "09121230006", nationalId: "0087654321" });

    for (const [u, mobile] of [
      [a, "09121230002"],
      [b, "09121230003"],
      [c, "09121230004"],
      [d, "09121230005"],
      [e, "09121230006"],
    ] as const) {
      const res = await loginAs(mobile);
      expect(res.status, mobile).toBe(200); // the sign-in itself always works
      expect(await ownPersonId(u.user.id), mobile).toBeNull();
    }
    expect((await db.personProfile.findUniqueOrThrow({ where: { id: taken.id } })).userId).toBe(
      other.user.id,
    );
  });

  it("treats a linked but deactivated record as not linked", async () => {
    const { user, personId } = await linkedViewer();
    await db.personProfile.update({ where: { id: personId }, data: { isActive: false } });
    expect(await ownPersonId(user.id)).toBeNull();
  });
});

describe("account ↔ person link: manual (D-1704)", () => {
  it("needs admin.users (viewer and holding admin are refused)", async () => {
    const p = await person();
    for (const role of ["viewer", "holding_admin"]) {
      const { cookie } = await createUser(role);
      const res = await call(linkRoute, {
        method: "PUT",
        cookie,
        params: { id: p.id },
        body: { mobile: "09120000000" },
      });
      expect(res.status, role).toBe(403);
    }
  });

  it("links, refuses an account linked elsewhere, unlinks — all audited", async () => {
    const { cookie } = await createUser("super_admin");
    const { user } = await createUser("viewer", { mobile: "09121230010" });
    const p = await person();
    const q = await person();

    const linked = await call(linkRoute, {
      method: "PUT",
      cookie,
      params: { id: p.id },
      body: { mobile: "۰۹۱۲۱۲۳۰۰۱۰" },
    });
    expect(linked.status, JSON.stringify(linked.json)).toBe(200);
    expect(linked.json.account.userId).toBe(user.id);
    expect((await call(accountRoute, { cookie, params: { id: p.id } })).json.account.mobile).toBe(
      "09121230010",
    );

    const twice = await call(linkRoute, {
      method: "PUT",
      cookie,
      params: { id: q.id },
      body: { mobile: "09121230010" },
    });
    expect(twice.status).toBe(409);
    const unknown = await call(linkRoute, {
      method: "PUT",
      cookie,
      params: { id: q.id },
      body: { mobile: "09129999999" },
    });
    expect(unknown.status).toBe(400);
    expect(unknown.json.fieldErrors.mobile).toBeTruthy();

    expect((await call(unlinkRoute, { method: "DELETE", cookie, params: { id: p.id } })).status).toBe(200);
    expect(await ownPersonId(user.id)).toBeNull();
    expect(await db.adminChangeLog.count({ where: { resource: "person_account", resourceId: p.id } })).toBe(
      2,
    );
  });
});

/** Course → run → enrollment (with an optional SpotPlayer licence) of a person. */
async function enrollment(personId: string, opts: { license?: string; finished?: boolean } = {}) {
  n += 1;
  const course = await db.learningCourse.create({
    data: { title: `دوره‌ی آزمایشی ${n}`, learningType: "formal", delivery: "offline", durationHours: 8 },
  });
  const run = await db.learningRun.create({
    data: {
      courseId: course.id,
      title: "اجرای ۱",
      delivery: "offline",
      criteria: [],
      status: opts.finished ? "finished" : "running",
      finishedAt: opts.finished ? new Date() : null,
    },
  });
  return db.learningEnrollment.create({
    data: {
      runId: run.id,
      personId,
      status: opts.finished ? "passed" : "in_progress",
      achievedPercent: 85,
      earnedHours: 8,
      spotPlayerLicense: opts.license ?? null,
      spotPlayerUrl: opts.license ? "https://example.test/play" : null,
    },
  });
}

describe("SpotPlayer licence of the personal panel (D-1710)", () => {
  it("returns only the caller's own licence, uncached", async () => {
    const me = await linkedViewer();
    const other = await linkedViewer();
    const mine = await enrollment(me.personId, { license: "KEY-MINE" });
    const theirs = await enrollment(other.personId, { license: "KEY-THEIRS" });
    const without = await enrollment(me.personId);

    const ok = await call(licenseRoute, { cookie: me.cookie, params: { id: mine.id } });
    expect(ok.status).toBe(200);
    expect(ok.json.license).toBe("KEY-MINE");
    expect(ok.headers.get("cache-control")).toMatch(/no-store/);

    const steal = await call(licenseRoute, { cookie: me.cookie, params: { id: theirs.id } });
    expect(steal.status).toBe(404);
    expect(JSON.stringify(steal.json)).not.toContain("KEY-THEIRS");
    expect((await call(licenseRoute, { cookie: me.cookie, params: { id: without.id } })).status).toBe(404);
    expect((await call(licenseRoute, { cookie: me.cookie, params: { id: "not-a-uuid" } })).status).toBe(404);
  });

  it("is 401 without a session, 404 for an unlinked account, 403 without viewer.learning", async () => {
    const { personId } = await linkedViewer();
    const e = await enrollment(personId, { license: "KEY" });
    expect((await call(licenseRoute, { params: { id: e.id } })).status).toBe(401);
    const unlinked = await createUser("viewer");
    expect((await call(licenseRoute, { cookie: unlinked.cookie, params: { id: e.id } })).status).toBe(404);
    const assessor = await createUser("assessor");
    expect((await call(licenseRoute, { cookie: assessor.cookie, params: { id: e.id } })).status).toBe(403);
  });

  it("never puts the licence key in the learning page data", async () => {
    const { personId } = await linkedViewer();
    await enrollment(personId, { license: "KEY-SECRET" });
    const l = await myLearning(personId);
    expect(l.courses).toHaveLength(1);
    expect(l.courses[0]!.hasLicense).toBe(true);
    expect(JSON.stringify(l)).not.toContain("KEY-SECRET");
  });

  it("shows results only once the run's results are recorded", async () => {
    const { personId } = await linkedViewer();
    await enrollment(personId);
    await enrollment(personId, { finished: true });
    const l = await myLearning(personId);
    const open = l.courses.find((c) => !c.finished)!;
    const done = l.courses.find((c) => c.finished)!;
    expect(open.achievedPercent).toBeNull();
    expect(open.earnedHours).toBeNull();
    expect(done.achievedPercent).toBe(85);
    expect(done.when).toBe("past");
    expect(l.totals).toMatchObject({ passed: 1, hours: 8, open: 1 });
  });
});

/** A centre candidate of a person with a general and a psychological competency on the profile. */
async function candidate(personId: string, finalized: boolean) {
  n += 1;
  const entryPath = await db.assignmentEntryPath.create({ data: { name: `طرح ${n}`, kind: "appointment" } });
  const family = await db.jobFamily.create({ data: { name: `گروه ${n}` } });
  const title = await db.jobTitle.create({ data: { name: `مدیر ${n}`, familyId: family.id, level: 2 } });
  const center = await db.assessmentCenter.create({
    data: {
      code: `AC-${n}`,
      title: `کانون ${n}`,
      entryPathId: entryPath.id,
      status: finalized ? "closed" : "running",
    },
  });
  const general = await db.competency.create({ data: { name: `تصمیم‌گیری ${n}`, category: "general" } });
  const psych = await db.competency.create({ data: { name: `سلامت روان ${n}`, category: "psychological" } });
  const c = await db.assessmentCandidate.create({
    data: {
      centerId: center.id,
      personId,
      targetJobTitleId: title.id,
      status: finalized ? "finalized" : "assessed",
      finalizedAt: finalized ? new Date() : null,
      centerScore: 71,
      finalScore: 68.5,
      recommendation: "reject",
      strengths: "تحلیل خوب",
      developmentAreas: "کار تیمی",
      growthCenterOpinion: "نظر داخلی مرکز",
      profile: {
        create: [
          { competencyId: general.id, consensusScore: 55, expectedScore: 70 },
          { competencyId: psych.id, consensusScore: 30, expectedScore: 60 },
        ],
      },
    },
  });
  return { candidateId: c.id, familyId: family.id };
}

describe("«کارنامه‌ی من» without numbers (D-1709)", () => {
  it("shows levels and feedback of a finalized result, never scores, opinions, recommendation or psychology", async () => {
    const { personId } = await linkedViewer();
    await candidate(personId, true);
    const [a] = await myAssessments(personId);
    expect(a!.finalized).toBe(true);
    expect(a!.strengths).toBe("تحلیل خوب");
    expect(a!.competencies).toHaveLength(1);
    expect(a!.competencies[0]).toMatchObject({ meets: false });
    const text = JSON.stringify(a);
    for (const hidden of ["سلامت روان", "نظر داخلی مرکز", "reject", "68.5"]) {
      expect(text, hidden).not.toContain(hidden);
    }
    for (const key of [
      "centerScore",
      "psychologyScore",
      "finalScore",
      "recommendation",
      "growthCenterOpinion",
    ]) {
      expect(a, key).not.toHaveProperty(key);
    }
    expect(Object.keys(a!.competencies[0]!).sort()).toEqual(["categoryLabel", "level", "meets", "name"]);
  });

  it("before finalization shows only the process status", async () => {
    const { personId } = await linkedViewer();
    await candidate(personId, false);
    const [a] = await myAssessments(personId);
    expect(a!.finalized).toBe(false);
    expect(a!.strengths).toBeNull();
    expect(a!.developmentAreas).toBeNull();
    expect(a!.competencies).toEqual([]);
  });

  it("only returns the person's own centres", async () => {
    const me = await linkedViewer();
    const other = await linkedViewer();
    await candidate(other.personId, true);
    expect(await myAssessments(me.personId)).toEqual([]);
  });
});

describe("«ساماندهی و پایش من» (D-1711)", () => {
  it("hides pending certificates and lets only the owner print a valid one", async () => {
    const me = await linkedViewer();
    const other = await linkedViewer();
    const family = await db.jobFamily.create({ data: { name: "مالی آزمایشی" } });
    // One live (pending/valid) certificate per person × family: the pending one is in another family.
    const family2 = await db.jobFamily.create({ data: { name: "منابع انسانی آزمایشی" } });
    const valid = await db.professionalCertificate.create({
      data: {
        personId: me.personId,
        familyId: family.id,
        level: 2,
        status: "valid",
        number: "1405-0001",
        issuedAt: new Date(),
        expiresAt: new Date(Date.now() + 1e10),
      },
    });
    await db.professionalCertificate.create({
      data: { personId: me.personId, familyId: family2.id, level: 1, status: "pending" },
    });
    const revoked = await db.professionalCertificate.create({
      data: {
        personId: me.personId,
        familyId: family.id,
        level: 3,
        status: "revoked",
        number: "1405-0002",
        issuedAt: new Date(),
        expiresAt: new Date(Date.now() + 1e10),
        endedAt: new Date(),
        endReason: "ابطال آزمایشی",
      },
    });

    const o = await myOrganizing(me.personId);
    expect(o.certificates.map((c) => c.number).sort()).toEqual(["1405-0001", "1405-0002"]);
    expect(o.certificates.find((c) => c.id === revoked.id)!.printable).toBe(false);

    expect(await myPrintableCertificate(me.personId, valid.id)).toBe(valid.id);
    expect(await myPrintableCertificate(other.personId, valid.id)).toBeNull();
    expect(await myPrintableCertificate(me.personId, revoked.id)).toBeNull();
    expect(await myPrintableCertificate(me.personId, "bad-id")).toBeNull();
  });
});
