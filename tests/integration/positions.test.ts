import { beforeEach, describe, expect, it } from "vitest";
import { DELETE as removeFamily } from "@/app/api/admin/job-families/[id]/route";
import { POST as createFamily } from "@/app/api/admin/job-families/route";
import { DELETE as removeTitle } from "@/app/api/admin/job-titles/[id]/route";
import { GET as listTitles, POST as createTitle } from "@/app/api/admin/job-titles/route";
import { DELETE as removeUnit, PUT as updateUnit } from "@/app/api/admin/org-units/[id]/route";
import { GET as listUnits, POST as createUnit } from "@/app/api/admin/org-units/route";
import { PUT as updatePost } from "@/app/api/admin/work-posts/[id]/route";
import { GET as listPosts, POST as createPost } from "@/app/api/admin/work-posts/route";
import { db } from "@/lib/db";
import { call, createUser, freshDb } from "../support/api";

beforeEach(freshDb);

async function admin() {
  return (await createUser("super_admin")).cookie;
}

async function unit(cookie: string, body: Record<string, unknown>) {
  const res = await call(createUnit, { cookie, body });
  expect(res.status, JSON.stringify(res.json)).toBe(201);
  return res.json.item as { id: string; path: string[] };
}

async function catalog(cookie: string) {
  const family = await call(createFamily, { cookie, body: { name: "مالی" } });
  const manager = await call(createTitle, {
    cookie,
    body: { name: "مدیر مالی", familyId: family.json.item.id, level: 2 },
  });
  const expert = await call(createTitle, {
    cookie,
    body: { name: "کارشناس مالی", familyId: family.json.item.id, level: 4 },
  });
  return {
    familyId: family.json.item.id as string,
    managerId: manager.json.item.id,
    expertId: expert.json.item.id,
  };
}

describe("positions access", () => {
  it("is limited to admin.job_positions (super admin)", async () => {
    expect((await call(listUnits)).status).toBe(401);
    for (const role of ["holding_admin", "company_admin", "viewer", "assessor"]) {
      const { cookie } = await createUser(role);
      expect((await call(listUnits, { cookie })).status, role).toBe(403);
      expect((await call(createFamily, { cookie, body: { name: "x" } })).status, role).toBe(403);
    }
  });
});

describe("org units", () => {
  it("builds a tree with paths and enforces kind nesting", async () => {
    const cookie = await admin();
    const root = await unit(cookie, { kind: "holding", name: "بنیاد" });
    const company = await unit(cookie, { kind: "company", name: "شرکت الف", parentId: root.id });
    const division = await unit(cookie, { kind: "division", name: "معاونت مالی", parentId: company.id });
    expect(division.path).toEqual(["بنیاد", "شرکت الف"]);

    const rootDept = await call(createUnit, { cookie, body: { kind: "department", name: "اداره" } });
    expect(rootDept.status).toBe(400);
    expect(rootDept.json.fieldErrors.kind).toBeTruthy();
    const holdingUnderDivision = await call(createUnit, {
      cookie,
      body: { kind: "holding", name: "x", parentId: division.id },
    });
    expect(holdingUnderDivision.status).toBe(400);

    const list = await call(listUnits, { cookie });
    const byName = Object.fromEntries(list.json.items.map((u: { name: string }) => [u.name, u]));
    expect(byName["بنیاد"]).toMatchObject({ childCount: 1, kindLabel: "هلدینگ / گروه" });
  });

  it("rejects sibling duplicates (Arabic letters folded) but allows the same name elsewhere", async () => {
    const cookie = await admin();
    const root = await unit(cookie, { kind: "holding", name: "بنیاد" });
    const a = await unit(cookie, { kind: "company", name: "شرکت الف", parentId: root.id });
    const b = await unit(cookie, { kind: "company", name: "شرکت ب", parentId: root.id });
    await unit(cookie, { kind: "division", name: "معاونت مالی", parentId: a.id });
    const dup = await call(createUnit, {
      cookie,
      body: { kind: "division", name: "معاونت مالي", parentId: a.id },
    });
    expect(dup.status).toBe(409);
    expect(dup.json.fieldErrors).toEqual({ name: "این مقدار تکراری است" });
    await unit(cookie, { kind: "division", name: "معاونت مالی", parentId: b.id });
  });

  it("can move a unit but never under itself or its subtree", async () => {
    const cookie = await admin();
    const root = await unit(cookie, { kind: "holding", name: "بنیاد" });
    const a = await unit(cookie, { kind: "company", name: "الف", parentId: root.id });
    const child = await unit(cookie, { kind: "company", name: "الف-۱", parentId: a.id });
    const cycle = await call(updateUnit, {
      cookie,
      method: "PUT",
      params: { id: a.id },
      body: { kind: "company", name: "الف", parentId: child.id },
    });
    expect(cycle.status).toBe(400);
    expect(cycle.json.fieldErrors.parentId).toBeTruthy();
    const moved = await call(updateUnit, {
      cookie,
      method: "PUT",
      params: { id: child.id },
      body: { kind: "company", name: "الف-۱", parentId: root.id },
    });
    expect(moved.status).toBe(200);
    expect(moved.json.item.path).toEqual(["بنیاد"]);
  });

  it("refuses to delete a unit that has sub-units or posts", async () => {
    const cookie = await admin();
    const { managerId } = await catalog(cookie);
    const root = await unit(cookie, { kind: "holding", name: "بنیاد" });
    const company = await unit(cookie, { kind: "company", name: "الف", parentId: root.id });
    expect((await call(removeUnit, { cookie, method: "DELETE", params: { id: root.id } })).status).toBe(409);
    await call(createPost, { cookie, body: { orgUnitId: company.id, jobTitleId: managerId } });
    expect((await call(removeUnit, { cookie, method: "DELETE", params: { id: company.id } })).status).toBe(
      409,
    );
  });
});

describe("org unit attributes", () => {
  it("stores holding scope/model and company province, clearing fields a kind does not carry", async () => {
    const cookie = await admin();
    const isfahan = await db.personVocabularyItem.create({ data: { kind: "province", name: "اصفهان" } });
    const gender = await db.personVocabularyItem.create({ data: { kind: "gender", name: "مرد" } });
    const holding = await call(createUnit, {
      cookie,
      body: {
        kind: "holding",
        name: "انرژی گستر سینا",
        industry: "انرژی",
        domain: "international",
        operatingModel: "centralized",
        provinceId: isfahan.id,
      },
    });
    expect(holding.json.item).toMatchObject({
      industry: "انرژی",
      domainLabel: "بین‌المللی",
      operatingModelLabel: "متمرکز",
      provinceId: null,
    });
    const company = await call(createUnit, {
      cookie,
      body: {
        kind: "company",
        name: "ایران تایر",
        parentId: holding.json.item.id,
        provinceId: isfahan.id,
        domain: "national",
      },
    });
    expect(company.json.item).toMatchObject({ provinceName: "اصفهان", domain: null });
    const wrongProvince = await call(createUnit, {
      cookie,
      body: { kind: "company", name: "x", parentId: holding.json.item.id, provinceId: gender.id },
    });
    expect(wrongProvince.status).toBe(400);
    expect(wrongProvince.json.fieldErrors.provinceId).toBeTruthy();
  });
});

describe("job catalogue", () => {
  it("keeps titles unique foundation-wide and protects used families/titles", async () => {
    const cookie = await admin();
    const { familyId, managerId } = await catalog(cookie);
    const dup = await call(createTitle, { cookie, body: { name: "مدير مالي", familyId, level: 1 } });
    expect(dup.status).toBe(409);
    const badFamily = await call(createTitle, {
      cookie,
      body: { name: "y", familyId: "3f1c2b8e-1a2b-4c3d-8e9f-0a1b2c3d4e5f", level: 1 },
    });
    expect(badFamily.json.fieldErrors.familyId).toBeTruthy();

    const usedFamily = await call(removeFamily, { cookie, method: "DELETE", params: { id: familyId } });
    expect(usedFamily.status).toBe(409);
    expect(usedFamily.json.message).toContain("عناوین شغلی");

    const root = await unit(cookie, { kind: "company", name: "الف" });
    await call(createPost, { cookie, body: { orgUnitId: root.id, jobTitleId: managerId } });
    const usedTitle = await call(removeTitle, { cookie, method: "DELETE", params: { id: managerId } });
    expect(usedTitle.status).toBe(409);
    expect(usedTitle.json.message).toContain("پست‌های سازمانی");

    const titles = await call(listTitles, { cookie, url: `http://t/x?familyId=${familyId}` });
    expect(titles.json.items.find((t: { id: string }) => t.id === managerId)).toMatchObject({
      levelLabel: "میانی",
      managerial: true,
      postCount: 1,
      seatCount: 1,
    });
  });
});

describe("work posts", () => {
  it("places a title in a unit with capacity, one post per title per unit", async () => {
    const cookie = await admin();
    const { managerId, expertId } = await catalog(cookie);
    const root = await unit(cookie, { kind: "holding", name: "بنیاد" });
    const company = await unit(cookie, { kind: "company", name: "شرکت الف", parentId: root.id });
    const division = await unit(cookie, { kind: "division", name: "معاونت مالی", parentId: company.id });

    const post = await call(createPost, {
      cookie,
      body: { orgUnitId: division.id, jobTitleId: managerId, isTarget: true, code: " FIN-01 " },
    });
    expect(post.status).toBe(201);
    expect(post.json.item).toMatchObject({
      displayLabel: "مدیر مالی — شرکت الف / معاونت مالی",
      orgUnitPath: ["بنیاد", "شرکت الف", "معاونت مالی"],
      code: "FIN-01",
      capacity: 1,
      isTarget: true,
    });

    const dup = await call(createPost, { cookie, body: { orgUnitId: division.id, jobTitleId: managerId } });
    expect(dup.status).toBe(409);
    expect(dup.json.fieldErrors.jobTitleId).toBeTruthy();

    const target = await call(createPost, {
      cookie,
      body: { orgUnitId: division.id, jobTitleId: expertId, isTarget: true },
    });
    expect(target.status).toBe(400);
    expect(target.json.fieldErrors.isTarget).toBeTruthy();

    const experts = await call(createPost, {
      cookie,
      body: { orgUnitId: division.id, jobTitleId: expertId, capacity: "۱۲" },
    });
    expect(experts.json.item.capacity).toBe(12);

    const sameCode = await call(createPost, {
      cookie,
      body: { orgUnitId: company.id, jobTitleId: managerId, code: "FIN-01" },
    });
    expect(sameCode.status).toBe(409);

    const inDivision = await call(listPosts, { cookie, url: `http://t/x?orgUnitId=${division.id}` });
    expect(inDivision.json.items).toHaveLength(2);
    const renamed = await call(updateUnit, {
      cookie,
      method: "PUT",
      params: { id: company.id },
      body: { kind: "company", name: "شرکت ب", parentId: root.id },
    });
    expect(renamed.status).toBe(200);
    const after = await call(updatePost, {
      cookie,
      method: "PUT",
      params: { id: post.json.item.id },
      body: { orgUnitId: division.id, jobTitleId: managerId, capacity: 2 },
    });
    expect(after.json.item).toMatchObject({ displayLabel: "مدیر مالی — شرکت ب / معاونت مالی", capacity: 2 });

    const logs = await db.adminChangeLog.findMany({ where: { resource: "work_posts" } });
    expect(logs.map((l) => l.action).sort()).toEqual(["create", "create", "update"]);
  });
});
