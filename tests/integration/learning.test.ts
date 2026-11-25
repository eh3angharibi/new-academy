import { beforeEach, describe, expect, it } from "vitest";
import { POST as createCompetency } from "@/app/api/admin/competencies/route";
import { POST as createFamily } from "@/app/api/admin/job-families/route";
import { DELETE as removeCourse, PUT as updateCourse } from "@/app/api/admin/learning-courses/[id]/route";
import { GET as listCourses, POST as createCourse } from "@/app/api/admin/learning-courses/route";
import { POST as createScale } from "@/app/api/admin/rating-scales/route";
import { db } from "@/lib/db";
import { call, createUser, freshDb } from "../support/api";

beforeEach(freshDb);

const admin = async () => (await createUser("super_admin")).cookie;

const base = {
  title: "مهارت‌های تصمیم‌گیری",
  learningType: "formal",
  delivery: "in_person",
  durationHours: "۱۲",
  criteria: [
    { label: "آزمون پایانی", weight: 3 },
    { label: "حضور", weight: 1, source: "attendance" },
  ],
};

async function course(cookie: string, body: Record<string, unknown> = {}) {
  return call(createCourse, { cookie, body: { ...base, ...body } });
}

describe("learning courses access", () => {
  it("needs a session and admin.learning_development", async () => {
    expect((await call(listCourses)).status).toBe(401);
    for (const role of ["viewer", "assessor"]) {
      const { cookie } = await createUser(role);
      expect((await call(listCourses, { cookie })).status, role).toBe(403);
      expect((await course(cookie)).status, role).toBe(403);
    }
  });
});

describe("course catalogue (D-901..D-903)", () => {
  it("creates a course with Persian digits, criteria shares and audience", async () => {
    const cookie = await admin();
    const family = await call(createFamily, { cookie, body: { name: "مالی" } });
    const res = await course(cookie, { familyIds: [family.json.item.id], levels: ["2", "3"] });
    expect(res.status, JSON.stringify(res.json)).toBe(201);
    expect(res.json.item).toMatchObject({
      title: "مهارت‌های تصمیم‌گیری",
      durationHours: 12,
      families: [{ name: "مالی" }],
      levels: [2, 3],
    });
    expect(res.json.item.criteria.map((c: { share: number }) => c.share)).toEqual([75, 25]);
  });

  it("validates criteria, links and duplicates", async () => {
    const cookie = await admin();
    const noCriteria = await course(cookie, { criteria: [] });
    expect(noCriteria.status).toBe(400);
    const twoAttendance = await course(cookie, {
      criteria: [
        { label: "حضور الف", weight: 1, source: "attendance" },
        { label: "حضور ب", weight: 1, source: "attendance" },
      ],
    });
    expect(twoAttendance.status).toBe(400);
    const badLink = await course(cookie, { links: [{ title: "x", url: "javascript:alert(1)" }] });
    expect(badLink.status).toBe(400);

    expect((await course(cookie, { code: "C-1" })).status).toBe(201);
    const dupTitle = await course(cookie, { title: "مهارت‌هاي تصمیم‌گیری" });
    expect(dupTitle.status).toBe(409);
    expect(dupTitle.json.fieldErrors.title).toBeTruthy();
    const dupCode = await course(cookie, { title: "دوره‌ی دیگر", code: "C-1" });
    expect(dupCode.status).toBe(409);
    expect(dupCode.json.fieldErrors.code).toBeTruthy();
  });

  it("targets only active competencies and shows the target level", async () => {
    const cookie = await admin();
    await call(createScale, {
      cookie,
      body: {
        name: "مقیاس",
        levels: [
          { title: "پایه", minScore: 0 },
          { title: "پیشرفته", minScore: 70 },
        ],
      },
    });
    const comp = await call(createCompetency, {
      cookie,
      body: { name: "تصمیم‌گیری", category: "general", scoring: "scored" },
    });
    const off = await call(createCompetency, {
      cookie,
      body: { name: "قدیمی", category: "general", scoring: "scored", isActive: false },
    });

    const inactive = await course(cookie, {
      competencies: [{ competencyId: off.json.item.id, targetScore: 70 }],
    });
    expect(inactive.status).toBe(400);

    const res = await course(cookie, {
      competencies: [{ competencyId: comp.json.item.id, targetScore: 75 }],
    });
    expect(res.status, JSON.stringify(res.json)).toBe(201);
    expect(res.json.item.competencies[0]).toMatchObject({
      name: "تصمیم‌گیری",
      targetScore: 75,
      targetLevel: "پیشرفته",
    });
  });

  it("updates children and deletes the course", async () => {
    const cookie = await admin();
    const c = (await course(cookie)).json.item as { id: string };
    const upd = await call(updateCourse, {
      cookie,
      method: "PUT",
      params: { id: c.id },
      body: {
        ...base,
        criteria: [{ label: "پروژه", weight: 1 }],
        links: [{ title: "منبع", url: "https://example.com" }],
      },
    });
    expect(upd.status, JSON.stringify(upd.json)).toBe(200);
    expect(upd.json.item.criteria).toEqual([expect.objectContaining({ label: "پروژه", share: 100 })]);
    expect(upd.json.item.links).toEqual([{ title: "منبع", url: "https://example.com" }]);
    expect((await call(removeCourse, { cookie, method: "DELETE", params: { id: c.id } })).status).toBe(200);
    expect(await db.learningCourse.count()).toBe(0);
  });
});
