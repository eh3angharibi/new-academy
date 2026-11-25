import { beforeEach, describe, expect, it } from "vitest";
import { GET as getPerson } from "@/app/api/admin/hr/people/[id]/route";
import { DELETE as remove, PUT as update } from "@/app/api/admin/hr/assignments/[id]/route";
import { GET as assignablePosts } from "@/app/api/admin/hr/assignments/posts/route";
import { GET as list, POST as create } from "@/app/api/admin/hr/assignments/route";
import { DELETE as removePost, GET as getPost } from "@/app/api/admin/work-posts/[id]/route";
import { db } from "@/lib/db";
import { call, createUser, freshDb } from "../support/api";

beforeEach(freshDb);

/** A company with a manager post (capacity 1, target) and an expert post (capacity 2). */
async function fixture() {
  const family = await db.jobFamily.create({ data: { name: "مالی" } });
  const manager = await db.jobTitle.create({ data: { name: "مدیر مالی", familyId: family.id, level: 2 } });
  const expert = await db.jobTitle.create({ data: { name: "کارشناس مالی", familyId: family.id, level: 4 } });
  const root = await db.orgUnit.create({ data: { kind: "holding", name: "بنیاد" } });
  const company = await db.orgUnit.create({ data: { kind: "company", name: "شرکت الف", parentId: root.id } });
  const managerPost = await db.workPost.create({
    data: { orgUnitId: company.id, jobTitleId: manager.id, capacity: 1, isTarget: true },
  });
  const expertPost = await db.workPost.create({
    data: { orgUnitId: company.id, jobTitleId: expert.id, capacity: 2 },
  });
  const person = (firstName: string) => db.personProfile.create({ data: { firstName, lastName: "آزمایشی" } });
  return { company, managerPost, expertPost, person };
}

describe("assignments API", () => {
  it("needs admin.hr_core", async () => {
    expect((await call(list)).status).toBe(401);
    const { cookie } = await createUser("viewer");
    expect((await call(list, { cookie })).status).toBe(403);
  });

  it("seats a person, fills «سمت فعلی» and the post's occupants, and flags target posts", async () => {
    const { cookie } = await createUser("super_admin");
    const f = await fixture();
    const ali = await f.person("علی");
    const path = await db.assignmentEntryPath.create({ data: { name: "انتصابات", kind: "appointment" } });
    const res = await call(create, {
      cookie,
      body: {
        personId: ali.id,
        workPostId: f.managerPost.id,
        entryPathId: path.id,
        effectiveFrom: "1404/01/01",
      },
    });
    expect(res.status, JSON.stringify(res.json)).toBe(201);
    expect(res.json.item).toMatchObject({
      personName: "علی آزمایشی",
      postLabel: "مدیر مالی — بنیاد / شرکت الف",
      effectiveFrom: "2025-03-21",
      effectiveTo: null,
      status: "current",
      entryPathName: "انتصابات",
      needsApproval: true,
    });

    const person = await call(getPerson, { cookie, params: { id: ali.id } });
    expect(person.json.item).toMatchObject({ currentPosition: "مدیر مالی", entryPath: "انتصابات" });
    const post = await call(getPost, { cookie, params: { id: f.managerPost.id } });
    expect(post.json.item.occupants).toEqual(["علی آزمایشی"]);

    const offered = await call(assignablePosts, { cookie, url: `http://t/x?orgUnitId=${f.company.id}` });
    expect(offered.json.items.find((p: { id: string }) => p.id === f.managerPost.id)).toMatchObject({
      occupied: 1,
      capacity: 1,
      isTarget: true,
    });

    const logs = await db.adminChangeLog.findMany({ where: { resource: "assignments" } });
    expect(logs).toHaveLength(1);
  });

  it("enforces post capacity over overlapping periods", async () => {
    const { cookie } = await createUser("super_admin");
    const f = await fixture();
    const [a, b, c] = await Promise.all([f.person("الف"), f.person("ب"), f.person("ج")]);
    const seat = (personId: string, from: string, to?: string) =>
      call(create, {
        cookie,
        body: { personId, workPostId: f.managerPost.id, effectiveFrom: from, effectiveTo: to },
      });
    expect((await seat(a.id, "2024-01-01", "2024-12-31")).status).toBe(201);
    const full = await seat(b.id, "2024-06-01");
    expect(full.status).toBe(409);
    expect(full.json.fieldErrors.workPostId).toBe("ظرفیت این پست پر است");
    // After the first holder leaves the seat is free again.
    expect((await seat(b.id, "2025-01-01")).status).toBe(201);
    // Experts: capacity 2.
    for (const p of [a, b]) {
      expect(
        (
          await call(create, {
            cookie,
            body: {
              personId: p.id,
              workPostId: f.expertPost.id,
              effectiveFrom: "2026-01-01",
              isPrimary: false,
            },
          })
        ).status,
      ).toBe(201);
    }
    const third = await call(create, {
      cookie,
      body: { personId: c.id, workPostId: f.expertPost.id, effectiveFrom: "2026-01-01" },
    });
    expect(third.status).toBe(409);
  });

  it("only accepts an entry path that targets the post's job family and level", async () => {
    const { cookie } = await createUser("super_admin");
    const f = await fixture();
    const ali = await f.person("علی");
    const hr = await db.jobFamily.create({ data: { name: "منابع انسانی" } });
    const finance = (await db.jobTitle.findFirstOrThrow({ where: { name: "مدیر مالی" } })).familyId;
    const hrOnly = await db.assignmentEntryPath.create({
      data: { name: "چمران ۱", kind: "talent", families: { create: [{ jobFamilyId: hr.id }] } },
    });
    const managersOnly = await db.assignmentEntryPath.create({
      data: { name: "انتصابات", kind: "appointment", levels: [1, 2, 3] },
    });
    const both = await db.assignmentEntryPath.create({
      data: {
        name: "چمران ۲",
        kind: "talent",
        families: { create: [{ jobFamilyId: hr.id }, { jobFamilyId: finance }] },
      },
    });
    const seat = (workPostId: string, entryPathId: string) =>
      call(create, {
        cookie,
        body: { personId: ali.id, workPostId, entryPathId, effectiveFrom: "2025-01-01", isPrimary: false },
      });

    const wrongFamily = await seat(f.managerPost.id, hrOnly.id);
    expect(wrongFamily.status).toBe(400);
    expect(wrongFamily.json.fieldErrors.entryPathId).toBe(
      "این نحوه‌ی ورود شامل گروه شغلی یا سطح این پست نیست",
    );
    // Expert seat (level 4) is outside a managers-only path.
    expect((await seat(f.expertPost.id, managersOnly.id)).status).toBe(400);
    expect((await seat(f.managerPost.id, managersOnly.id)).status).toBe(201);
    expect((await seat(f.expertPost.id, both.id)).status).toBe(201);
  });

  it("capacity counts holders on the same day, not every holder in the period", async () => {
    const { cookie } = await createUser("super_admin");
    const f = await fixture();
    const [a, b, c, d] = await Promise.all([f.person("الف"), f.person("ب"), f.person("ج"), f.person("د")]);
    const seat = (personId: string, from: string, to?: string) =>
      call(create, {
        cookie,
        body: {
          personId,
          workPostId: f.expertPost.id,
          effectiveFrom: from,
          effectiveTo: to,
          isPrimary: false,
        },
      });
    // Capacity 2: «الف» then «ب» hold one seat in turn, «ج» holds the other all year.
    expect((await seat(a.id, "2025-01-01", "2025-05-31")).status).toBe(201);
    expect((await seat(b.id, "2025-07-01", "2025-12-31")).status).toBe(201);
    expect((await seat(c.id, "2025-01-01", "2025-12-31")).status).toBe(201);
    // June has a free seat, but «د» for the whole summer would be a third holder in July.
    expect((await seat(d.id, "2025-06-01", "2025-06-30")).status).toBe(201);
    expect((await seat(d.id, "2025-07-01", "2025-08-31")).status).toBe(409);
  });

  it("a new primary seat ends the previous open one; overlapping primaries are refused; concurrent roles are allowed", async () => {
    const { cookie } = await createUser("super_admin");
    const f = await fixture();
    const ali = await f.person("علی");
    const first = await call(create, {
      cookie,
      body: { personId: ali.id, workPostId: f.expertPost.id, effectiveFrom: "2024-01-01" },
    });
    const promoted = await call(create, {
      cookie,
      body: {
        personId: ali.id,
        workPostId: f.managerPost.id,
        effectiveFrom: "2025-03-01",
        centerApproved: true,
      },
    });
    expect(promoted.status).toBe(201);
    expect(promoted.json.item.needsApproval).toBe(false);
    const history = await call(list, { cookie, url: `http://t/x?personId=${ali.id}` });
    const earlier = history.json.items.find((a: { id: string }) => a.id === first.json.item.id);
    expect(earlier).toMatchObject({ effectiveTo: "2025-02-28", status: "ended" });

    // A primary seat inside the closed period clashes with it.
    const clash = await call(create, {
      cookie,
      body: {
        personId: ali.id,
        workPostId: f.expertPost.id,
        effectiveFrom: "2024-06-01",
        effectiveTo: "2024-08-01",
      },
    });
    expect(clash.status).toBe(409);
    expect(clash.json.fieldErrors.effectiveFrom).toBeTruthy();

    // Starting before the current primary is not a transfer either.
    const before = await call(create, {
      cookie,
      body: { personId: ali.id, workPostId: f.expertPost.id, effectiveFrom: "2025-01-01" },
    });
    expect(before.status).toBe(409);

    // A concurrent, non-primary role (e.g. a board seat) is fine.
    const board = await call(create, {
      cookie,
      body: { personId: ali.id, workPostId: f.expertPost.id, effectiveFrom: "2026-01-01", isPrimary: false },
    });
    expect(board.status).toBe(201);
    const person = await call(getPerson, { cookie, params: { id: ali.id } });
    expect(person.json.item.currentPosition).toBe("مدیر مالی");
  });

  it("validates dates and references, edits, deletes, and protects posts in use", async () => {
    const { cookie } = await createUser("super_admin");
    const f = await fixture();
    const ali = await f.person("علی");
    const backwards = await call(create, {
      cookie,
      body: {
        personId: ali.id,
        workPostId: f.expertPost.id,
        effectiveFrom: "2026-05-01",
        effectiveTo: "2026-04-01",
      },
    });
    expect(backwards.status).toBe(400);
    expect(backwards.json.fieldErrors.effectiveTo).toBeTruthy();
    const ghost = await call(create, {
      cookie,
      body: {
        personId: ali.id,
        workPostId: "3f1c2b8e-1a2b-4c3d-8e9f-0a1b2c3d4e5f",
        effectiveFrom: "2026-01-01",
      },
    });
    expect(ghost.json.fieldErrors.workPostId).toBeTruthy();

    const res = await call(create, {
      cookie,
      body: { personId: ali.id, workPostId: f.expertPost.id, effectiveFrom: "2026-01-01" },
    });
    const id = res.json.item.id as string;
    const ended = await call(update, {
      cookie,
      method: "PUT",
      params: { id },
      body: {
        personId: ali.id,
        workPostId: f.expertPost.id,
        effectiveFrom: "2026-01-01",
        effectiveTo: "2026-02-01",
      },
    });
    expect(ended.json.item).toMatchObject({ effectiveTo: "2026-02-01", status: "ended" });

    const postInUse = await call(removePost, { cookie, method: "DELETE", params: { id: f.expertPost.id } });
    expect(postInUse.status).toBe(409);
    expect(postInUse.json.message).toContain("اتصال فرد و شغل");

    expect((await call(remove, { cookie, method: "DELETE", params: { id } })).status).toBe(200);
    expect(await db.personJobAssignment.count()).toBe(0);
  });
});
