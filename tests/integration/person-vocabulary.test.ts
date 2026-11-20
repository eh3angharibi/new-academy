import { beforeEach, describe, expect, it } from "vitest";
import { DELETE as remove, GET as getOne, PUT as update } from "@/app/api/admin/person-vocabulary/[id]/route";
import { GET as list, POST as create } from "@/app/api/admin/person-vocabulary/route";
import { db } from "@/lib/db";
import { PERSON_VOCABULARY_KINDS } from "@/modules/person-vocabulary/kinds";
import {
  assertVocabularyItem,
  vocabularyCounts,
  vocabularyOptions,
} from "@/modules/person-vocabulary/service";
import { seedPersonVocabulary } from "../../scripts/seed-data/person-vocabulary";
import { call, createUser, freshDb } from "../support/api";

beforeEach(freshDb);

const BASE = "http://test.local/api/admin/person-vocabulary";
const listUrl = (kind: string, extra = "") => `${BASE}?kind=${kind}${extra}`;
const names = (items: { name: string }[]) => items.map((i) => i.name);

describe("person vocabulary API", () => {
  it("is super-admin only", async () => {
    expect((await call(list, { url: listUrl("gender") })).status).toBe(401);
    for (const role of ["holding_admin", "company_admin", "viewer"]) {
      const { cookie } = await createUser(role);
      expect((await call(list, { cookie, url: listUrl("gender") })).status, role).toBe(403);
    }
  });

  it("creates per kind, lists sorted, keeps kinds separate and logs to the audit log", async () => {
    const { cookie } = await createUser("super_admin");
    const a = await call(create, { cookie, body: { kind: "gender", name: "  زن  ", sortOrder: "۲" } });
    expect(a.status).toBe(201);
    expect(a.json.item).toMatchObject({ kind: "gender", name: "زن", sortOrder: 2, isActive: true });
    await call(create, { cookie, body: { kind: "gender", name: "مرد", sortOrder: 1 } });
    // The same name under another kind is allowed.
    expect((await call(create, { cookie, body: { kind: "marital_status", name: "مرد" } })).status).toBe(201);

    const res = await call(list, { cookie, url: listUrl("gender") });
    expect(names(res.json.items)).toEqual(["مرد", "زن"]);

    const logs = await db.adminChangeLog.findMany({ where: { resource: "person_vocabulary" } });
    expect(logs).toHaveLength(3);
    expect(logs.find((l) => l.resourceId === a.json.item.id)?.summary).toBe("جنسیت: زن");
  });

  it("requires a valid kind and name", async () => {
    const { cookie } = await createUser("super_admin");
    expect((await call(list, { cookie, url: BASE })).status).toBe(400);
    expect((await call(list, { cookie, url: listUrl("ghost") })).status).toBe(400);
    const bad = await call(create, { cookie, body: { kind: "ghost", name: "x" } });
    expect(bad.status).toBe(400);
    expect(bad.json.fieldErrors.kind).toBeTruthy();
    const empty = await call(create, { cookie, body: { kind: "gender", name: "   " } });
    expect(empty.json.fieldErrors.name).toBe("این فیلد الزامی است");
  });

  it("rejects duplicates after folding Arabic letters, digits and spacing (409 on the field)", async () => {
    const { cookie } = await createUser("super_admin");
    await call(create, { cookie, body: { kind: "university", name: "دانشگاه علم و صنعت" } });
    await call(create, { cookie, body: { kind: "recruitment_method", name: "آزمون 1405" } });
    for (const [kind, name] of [
      ["university", "دانشگاه  علم و صنعت"],
      ["university", "دانشگاه علم و صنعت "],
      ["recruitment_method", "آزمون ۱۴۰۵"],
    ]) {
      const dup = await call(create, { cookie, body: { kind, name } });
      expect(dup.status, name).toBe(409);
      expect(dup.json.fieldErrors).toEqual({ name: "این مقدار تکراری است" });
    }
    const arabic = await call(create, { cookie, body: { kind: "gender", name: "زني" } });
    expect(arabic.json.item.name).toBe("زنی");
    expect((await call(create, { cookie, body: { kind: "gender", name: "زنی" } })).status).toBe(409);
  });

  it("keeps the ZWNJ in stored names", async () => {
    const { cookie } = await createUser("super_admin");
    const r = await call(create, { cookie, body: { kind: "contract_type", name: "پاره‌وقت" } });
    expect(r.json.item.name).toBe("پاره‌وقت");
  });

  it("updates name/order/status but never the kind; renaming onto a sibling is a 409", async () => {
    const { cookie } = await createUser("super_admin");
    const a = (await call(create, { cookie, body: { kind: "gender", name: "مرد" } })).json.item;
    await call(create, { cookie, body: { kind: "gender", name: "زن" } });
    const put = (body: object) => call(update, { method: "PUT", cookie, params: { id: a.id }, body });

    const res = await put({ kind: "marital_status", name: "آقا", sortOrder: 5, isActive: false });
    expect(res.status).toBe(200);
    expect(res.json.item).toMatchObject({ kind: "gender", name: "آقا", sortOrder: 5, isActive: false });
    // Saving the same name again is not a duplicate of itself.
    expect((await put({ name: "آقا", sortOrder: 5, isActive: true })).status).toBe(200);
    expect((await put({ name: "زن", sortOrder: 0, isActive: true })).status).toBe(409);

    const log = await db.adminChangeLog.findFirst({ where: { action: "update", resourceId: a.id } });
    expect(JSON.stringify(log?.metadata)).toContain("آقا");
  });

  it("filters active items, reads and deletes", async () => {
    const { cookie, user } = await createUser("super_admin");
    const a = (await call(create, { cookie, body: { kind: "gender", name: "مرد", isActive: false } })).json
      .item;
    await call(create, { cookie, body: { kind: "gender", name: "زن" } });
    const active = await call(list, { cookie, url: listUrl("gender", "&active=1") });
    expect(names(active.json.items)).toEqual(["زن"]);

    expect((await call(getOne, { cookie, params: { id: a.id } })).json.item.name).toBe("مرد");
    const del = await call(remove, { method: "DELETE", cookie, params: { id: a.id } });
    expect(del.status).toBe(200);
    expect((await call(getOne, { cookie, params: { id: a.id } })).status).toBe(404);
    expect(await db.adminChangeLog.count({ where: { action: "delete", actorId: user.id } })).toBe(1);
  });
});

describe("province → county hierarchy", () => {
  it("a county needs a province; other kinds never keep a parent", async () => {
    const { cookie } = await createUser("super_admin");
    const tehran = (await call(create, { cookie, body: { kind: "province", name: "تهران" } })).json.item;
    const gender = (await call(create, { cookie, body: { kind: "gender", name: "زن" } })).json.item;

    const missing = await call(create, { cookie, body: { kind: "county", name: "شمیرانات" } });
    expect(missing.status).toBe(400);
    expect(missing.json.fieldErrors).toEqual({ parentId: "این فیلد الزامی است" });

    const wrongKind = await call(create, {
      cookie,
      body: { kind: "county", name: "شمیرانات", parentId: gender.id },
    });
    expect(wrongKind.status).toBe(400);
    expect(wrongKind.json.fieldErrors.parentId).toBeTruthy();

    const county = await call(create, {
      cookie,
      body: { kind: "county", name: "شمیرانات", parentId: tehran.id },
    });
    expect(county.status).toBe(201);
    expect(county.json.item).toMatchObject({ parentId: tehran.id, parentName: "تهران" });

    // A flat kind silently drops a parent.
    const flat = await call(create, { cookie, body: { kind: "gender", name: "مرد", parentId: tehran.id } });
    expect(flat.json.item.parentId).toBeNull();

    const byParent = await call(list, { cookie, url: listUrl("county", `&parentId=${tehran.id}`) });
    expect(names(byParent.json.items)).toEqual(["شمیرانات"]);
  });

  it("a county can move to another province; a province with counties cannot be deleted", async () => {
    const { cookie } = await createUser("super_admin");
    const tehran = (await call(create, { cookie, body: { kind: "province", name: "تهران" } })).json.item;
    const alborz = (await call(create, { cookie, body: { kind: "province", name: "البرز" } })).json.item;
    const county = (
      await call(create, { cookie, body: { kind: "county", name: "کرج", parentId: tehran.id } })
    ).json.item;

    const moved = await call(update, {
      method: "PUT",
      cookie,
      params: { id: county.id },
      body: { name: "کرج", parentId: alborz.id, sortOrder: 0, isActive: true },
    });
    expect(moved.json.item.parentName).toBe("البرز");

    const blocked = await call(remove, { method: "DELETE", cookie, params: { id: alborz.id } });
    expect(blocked.status).toBe(409);
    expect(blocked.json.message).toContain("زیرمجموعه");
    expect((await call(remove, { method: "DELETE", cookie, params: { id: tehran.id } })).status).toBe(200);

    expect((await vocabularyOptions("county", [], { parentId: alborz.id }))[0]).toMatchObject({
      label: "کرج",
      parentId: alborz.id,
    });
  });
});

describe("person vocabulary helpers for other modules", () => {
  it("options hide inactive values except the ones a record already uses", async () => {
    const on = await db.personVocabularyItem.create({ data: { kind: "gender", name: "زن", sortOrder: 2 } });
    const off = await db.personVocabularyItem.create({
      data: { kind: "gender", name: "مرد", sortOrder: 1, isActive: false },
    });
    expect((await vocabularyOptions("gender")).map((o) => o.value)).toEqual([on.id]);
    expect((await vocabularyOptions("gender", [off.id, null])).map((o) => o.label)).toEqual(["مرد", "زن"]);
  });

  it("assertVocabularyItem rejects an id of another kind", async () => {
    const g = await db.personVocabularyItem.create({ data: { kind: "gender", name: "زن" } });
    await expect(assertVocabularyItem("gender", g.id, "genderId")).resolves.toBeUndefined();
    await expect(assertVocabularyItem("gender", null, "genderId")).resolves.toBeUndefined();
    await expect(assertVocabularyItem("marital_status", g.id, "maritalStatusId")).rejects.toMatchObject({
      status: 400,
      fieldErrors: { maritalStatusId: "گزینه‌ی انتخاب‌شده معتبر نیست" },
    });
  });

  it("seed fills only empty kinds and counts are per kind", async () => {
    await db.personVocabularyItem.create({ data: { kind: "gender", name: "سایر" } });
    await seedPersonVocabulary(db);
    await seedPersonVocabulary(db);
    const counts = await vocabularyCounts();
    expect(counts.gender).toEqual({ total: 1, active: 1 });
    expect(counts.marital_status.total).toBe(2);
    expect(counts.university.total).toBeGreaterThan(200);
    expect(counts.field_of_study.total).toBeGreaterThan(150);
    expect(counts.contract_type.total).toBe(15);
    expect(counts.recruitment_method.total).toBe(13);
    expect(counts.province.total).toBe(31);
    expect(counts.county.total).toBe(484);
    const tehran = await db.personVocabularyItem.findFirstOrThrow({
      where: { kind: "province", name: "تهران" },
    });
    const shemiranat = await db.personVocabularyItem.findFirstOrThrow({
      where: { kind: "county", name: "شمیرانات" },
    });
    expect(shemiranat.parentId).toBe(tehran.id);
    expect(Object.keys(counts)).toHaveLength(PERSON_VOCABULARY_KINDS.length);
  });
});
