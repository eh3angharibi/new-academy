import { beforeEach, describe, expect, it } from "vitest";
import { DELETE as removeCompetency, PUT as updateCompetency } from "@/app/api/admin/competencies/[id]/route";
import { GET as listCompetencies, POST as createCompetency } from "@/app/api/admin/competencies/route";
import { DELETE as removeModel, PUT as updateModel } from "@/app/api/admin/competency-models/[id]/route";
import { POST as modelStatus } from "@/app/api/admin/competency-models/[id]/status/route";
import { POST as createModel } from "@/app/api/admin/competency-models/route";
import { POST as createFamily } from "@/app/api/admin/job-families/route";
import { DELETE as removeScale, PUT as updateScale } from "@/app/api/admin/rating-scales/[id]/route";
import { GET as listScales, POST as createScale } from "@/app/api/admin/rating-scales/route";
import { call, createUser, freshDb } from "../support/api";

beforeEach(freshDb);

const admin = async () => (await createUser("super_admin")).cookie;

const LEVELS = [
  { title: "مقدماتی", minScore: 0 },
  { title: "متوسط", minScore: 40 },
  { title: "پیشرفته", minScore: 70 },
];

async function scale(cookie: string, body: Record<string, unknown> = {}) {
  const res = await call(createScale, { cookie, body: { name: "مقیاس سه‌سطحی", levels: LEVELS, ...body } });
  expect(res.status, JSON.stringify(res.json)).toBe(201);
  return res.json.item as { id: string; isDefault: boolean; levels: { title: string; maxScore: number }[] };
}

async function competency(cookie: string, body: Record<string, unknown> = {}) {
  const res = await call(createCompetency, {
    cookie,
    body: { name: "تحلیل مسئله", category: "general", scoring: "scored", ...body },
  });
  expect(res.status, JSON.stringify(res.json)).toBe(201);
  return res.json.item as { id: string; name: string; scale: { id: string } | null };
}

async function family(cookie: string, name = "مالی") {
  const res = await call(createFamily, { cookie, body: { name } });
  expect(res.status, JSON.stringify(res.json)).toBe(201);
  return res.json.item.id as string;
}

describe("competencies access", () => {
  it("needs a session and admin.competencies", async () => {
    expect((await call(listScales)).status).toBe(401);
    expect((await call(listCompetencies)).status).toBe(401);
    for (const role of ["viewer", "assessor"]) {
      const { cookie } = await createUser(role);
      expect((await call(listScales, { cookie })).status, role).toBe(403);
      expect((await call(listCompetencies, { cookie })).status, role).toBe(403);
      expect((await call(createCompetency, { cookie, body: { name: "x" } })).status, role).toBe(403);
    }
    // holding_admin has admin.competencies by default.
    const { cookie } = await createUser("holding_admin");
    expect((await call(listCompetencies, { cookie })).status).toBe(200);
  });
});

describe("rating scales (D-801)", () => {
  it("makes the first scale the default and moves the default to a newer one", async () => {
    const cookie = await admin();
    const first = await scale(cookie);
    expect(first.isDefault).toBe(true);
    // maxScore is the exclusive upper bound of a band (100 inclusive) — modules/rating-scales/levels.ts.
    expect(first.levels.map((l) => l.maxScore)).toEqual([40, 70, 100]);

    const second = await scale(cookie, { name: "مقیاس دوم", isDefault: true });
    expect(second.isDefault).toBe(true);
    const list = await call(listScales, { cookie });
    const defaults = list.json.items.filter((s: { isDefault: boolean }) => s.isDefault);
    expect(defaults.map((s: { id: string }) => s.id)).toEqual([second.id]);
  });

  it("validates bands and refuses duplicates", async () => {
    const cookie = await admin();
    const noZero = await call(createScale, {
      cookie,
      body: {
        name: "بد",
        levels: [
          { title: "الف", minScore: 10 },
          { title: "ب", minScore: 50 },
        ],
      },
    });
    expect(noZero.status).toBe(400);
    await scale(cookie);
    const dupName = await call(createScale, { cookie, body: { name: "مقیاس سه‌سطحي", levels: LEVELS } });
    expect(dupName.status).toBe(409);
    const dupTitle = await call(createScale, {
      cookie,
      body: {
        name: "دیگر",
        levels: [
          { title: "الف", minScore: 0 },
          { title: "الف", minScore: 50 },
        ],
      },
    });
    expect(dupTitle.status).toBe(400);
  });

  it("never deletes or un-defaults the default scale, nor a scale in use", async () => {
    const cookie = await admin();
    const def = await scale(cookie);
    const other = await scale(cookie, { name: "مقیاس دوم" });
    expect((await call(removeScale, { cookie, method: "DELETE", params: { id: def.id } })).status).toBe(409);
    const unDefault = await call(updateScale, {
      cookie,
      method: "PUT",
      params: { id: def.id },
      body: { name: "مقیاس سه‌سطحی", levels: LEVELS, isDefault: false },
    });
    expect(unDefault.status).toBe(409);

    await competency(cookie, { scaleId: other.id });
    expect((await call(removeScale, { cookie, method: "DELETE", params: { id: other.id } })).status).toBe(
      409,
    );
  });
});

describe("competency catalogue (D-802)", () => {
  it("falls back to the default scale and refuses an unknown one", async () => {
    const cookie = await admin();
    const def = await scale(cookie);
    const c = await competency(cookie);
    expect(c.scale?.id).toBe(def.id);
    const bad = await call(createCompetency, {
      cookie,
      body: {
        name: "کار تیمی",
        category: "general",
        scoring: "scored",
        scaleId: "00000000-0000-4000-8000-000000000000",
      },
    });
    expect(bad.status).toBe(400);
    expect(bad.json.fieldErrors.scaleId).toBeTruthy();
  });

  it("rejects an unknown category and updates indicators", async () => {
    const cookie = await admin();
    await scale(cookie);
    const bad = await call(createCompetency, {
      cookie,
      body: { name: "x", category: "unknown", scoring: "scored" },
    });
    expect(bad.status).toBe(400);
    expect(bad.json.fieldErrors.category).toBeTruthy();

    const c = await competency(cookie);
    const res = await call(updateCompetency, {
      cookie,
      method: "PUT",
      params: { id: c.id },
      body: {
        name: "تحلیل مسئله",
        category: "general",
        scoring: "scored",
        indicators: [{ text: "ریشه‌ی مشکل را می‌یابد" }, { text: "گزینه‌ها را می‌سنجد" }],
      },
    });
    expect(res.status, JSON.stringify(res.json)).toBe(200);
    expect(res.json.item.indicators).toEqual(["ریشه‌ی مشکل را می‌یابد", "گزینه‌ها را می‌سنجد"]);
  });
});

describe("competency models (D-804)", () => {
  async function setup() {
    const cookie = await admin();
    await scale(cookie);
    const a = await competency(cookie);
    const b = await competency(cookie, { name: "سلامت روان", category: "psychological", scoring: "gate" });
    const familyId = await family(cookie);
    return { cookie, a, b, familyId };
  }

  const body = (familyId: string, items: unknown[]) => ({
    name: "مدل مدیران مالی",
    familyId,
    levels: [2],
    items,
  });

  it("requires an expected score for scored competencies and rejects duplicates", async () => {
    const { cookie, a, b, familyId } = await setup();
    const noScore = await call(createModel, {
      cookie,
      body: body(familyId, [{ competencyId: a.id }, { competencyId: b.id }]),
    });
    expect(noScore.status).toBe(400);
    const dup = await call(createModel, {
      cookie,
      body: body(familyId, [
        { competencyId: a.id, expectedScore: 70 },
        { competencyId: a.id, expectedScore: 60 },
      ]),
    });
    expect(dup.status).toBe(400);
  });

  it("goes draft → approved → new version, archiving the old one on approval", async () => {
    const { cookie, a, b, familyId } = await setup();
    const created = await call(createModel, {
      cookie,
      body: body(familyId, [{ competencyId: a.id, expectedScore: 70 }, { competencyId: b.id }]),
    });
    expect(created.status, JSON.stringify(created.json)).toBe(201);
    const v1 = created.json.item;
    expect(v1).toMatchObject({ status: "draft", version: 1 });
    expect(v1.items[0]).toMatchObject({ expectedScore: 70, expectedLevel: "پیشرفته" });

    const approved = await call(modelStatus, {
      cookie,
      params: { id: v1.id },
      body: { action: "approve", approvalRef: "صورتجلسه ۱" },
    });
    expect(approved.status, JSON.stringify(approved.json)).toBe(200);
    expect(approved.json.item.status).toBe("approved");

    // Approved models are read-only.
    const edit = await call(updateModel, {
      cookie,
      method: "PUT",
      params: { id: v1.id },
      body: body(familyId, [{ competencyId: a.id, expectedScore: 60 }]),
    });
    expect(edit.status).toBe(409);
    expect((await call(removeModel, { cookie, method: "DELETE", params: { id: v1.id } })).status).toBe(409);

    const v2 = await call(modelStatus, { cookie, params: { id: v1.id }, body: { action: "new_version" } });
    expect(v2.status).toBe(200);
    expect(v2.json.item).toMatchObject({ status: "draft", version: 2 });
    // Only one open draft per lineage.
    const again = await call(modelStatus, { cookie, params: { id: v1.id }, body: { action: "new_version" } });
    expect(again.status).toBe(409);

    const approve2 = await call(modelStatus, {
      cookie,
      params: { id: v2.json.item.id },
      body: { action: "approve" },
    });
    expect(approve2.status).toBe(200);
    const versions = approve2.json.item.versions as { version: number; status: string }[];
    expect(versions).toEqual([
      expect.objectContaining({ version: 2, status: "approved" }),
      expect.objectContaining({ version: 1, status: "archived" }),
    ]);
  });

  it("refuses to approve a second model for the same scope", async () => {
    const { cookie, a, familyId } = await setup();
    const one = await call(createModel, {
      cookie,
      body: body(familyId, [{ competencyId: a.id, expectedScore: 70 }]),
    });
    const two = await call(createModel, {
      cookie,
      body: { ...body(familyId, [{ competencyId: a.id, expectedScore: 60 }]), name: "مدل دیگر" },
    });
    expect(
      (await call(modelStatus, { cookie, params: { id: one.json.item.id }, body: { action: "approve" } }))
        .status,
    ).toBe(200);
    const clash = await call(modelStatus, {
      cookie,
      params: { id: two.json.item.id },
      body: { action: "approve" },
    });
    expect(clash.status).toBe(409);
  });

  it("does not delete a competency used by a model", async () => {
    const { cookie, a, familyId } = await setup();
    await call(createModel, { cookie, body: body(familyId, [{ competencyId: a.id, expectedScore: 70 }]) });
    const res = await call(removeCompetency, { cookie, method: "DELETE", params: { id: a.id } });
    expect(res.status).toBe(409);
  });
});
