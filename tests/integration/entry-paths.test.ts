import { beforeEach, describe, expect, it } from "vitest";
import { POST as createAssignment } from "@/app/api/admin/hr/assignments/route";
import { DELETE as remove, GET as getOne, PUT as update } from "@/app/api/admin/hr/entry-paths/[id]/route";
import { GET as list, POST as create } from "@/app/api/admin/hr/entry-paths/route";
import { db } from "@/lib/db";
import { assertEntryPath, entryPathOptions } from "@/modules/entry-paths/service";
import { call, createUser, freshDb } from "../support/api";

beforeEach(freshDb);

const BASE = "http://test.local/api/admin/hr/entry-paths";
const names = (items: { name: string }[]) => items.map((i) => i.name);

describe("entry paths API", () => {
  it("needs admin.hr_core", async () => {
    expect((await call(list, { url: BASE })).status).toBe(401);
    const viewer = await createUser("viewer");
    expect((await call(list, { cookie: viewer.cookie, url: BASE })).status).toBe(403);
    const holding = await createUser("holding_admin");
    expect((await call(list, { cookie: holding.cookie, url: BASE })).status).toBe(200);
  });

  it("creates with kind, period and targets; lists sorted and filtered; rejects folded duplicates", async () => {
    const { cookie } = await createUser("super_admin");
    const finance = await db.jobFamily.create({ data: { name: "مالی", sortOrder: 2 } });
    const hr = await db.jobFamily.create({ data: { name: "منابع انسانی", sortOrder: 1 } });

    const a = await call(create, {
      cookie,
      body: {
        name: "  طرح استعدادیابی  چمران ۱ ",
        code: "CH1",
        kind: "talent",
        status: "closed",
        startDate: "1403/01/15",
        endDate: "1403/12/29",
        familyIds: [finance.id, hr.id],
        levels: ["3", "2"],
        sortOrder: "۲",
      },
    });
    expect(a.status, JSON.stringify(a.json)).toBe(201);
    expect(a.json.item).toMatchObject({
      name: "طرح استعدادیابی چمران ۱",
      code: "CH1",
      kind: "talent",
      kindLabel: "استعدادیابی",
      status: "closed",
      startDate: "2024-04-03",
      endDate: "2025-03-19",
      families: [{ name: "منابع انسانی" }, { name: "مالی" }],
      levels: [2, 3],
      levelLabels: ["میانی", "پایه"],
      sortOrder: 2,
      isActive: true,
      stats: { assignments: 0, people: 0, byFamily: [] },
    });
    await call(create, {
      cookie,
      body: { name: "کانون انتصابات مدیریتی", kind: "appointment", sortOrder: 1 },
    });
    await call(create, { cookie, body: { name: "دوره‌های توسعه‌ای", kind: "development", sortOrder: 3 } });

    expect(names((await call(list, { cookie, url: BASE })).json.items)).toEqual([
      "کانون انتصابات مدیریتی",
      "طرح استعدادیابی چمران ۱",
      "دوره‌های توسعه‌ای",
    ]);
    expect(names((await call(list, { cookie, url: `${BASE}?kind=development` })).json.items)).toEqual([
      "دوره‌های توسعه‌ای",
    ]);

    const dup = await call(create, { cookie, body: { name: "طرح استعدادیابي چمران 1", kind: "talent" } });
    expect(dup.status).toBe(409);
    expect(dup.json.fieldErrors).toEqual({ name: "این مقدار تکراری است" });
    const dupCode = await call(create, { cookie, body: { name: "چمران ۲", code: "ch1", kind: "talent" } });
    expect(dupCode.json.fieldErrors).toEqual({ code: "این مقدار تکراری است" });

    const bad = await call(create, { cookie, body: { name: "بی‌نوع", levels: ["5"] } });
    expect(bad.status).toBe(400);
    expect(Object.keys(bad.json.fieldErrors).sort()).toEqual(["kind", "levels.0"]);
    const backwards = await call(create, {
      cookie,
      body: { name: "وارونه", kind: "talent", startDate: "1404/02/01", endDate: "1404/01/01" },
    });
    expect(backwards.json.fieldErrors).toEqual({ endDate: "تاریخ پایان نمی‌تواند پیش از تاریخ شروع باشد" });

    const log = await db.adminChangeLog.findFirst({
      where: { resource: "entry_paths", resourceId: a.json.item.id },
    });
    expect(log?.summary).toBe("طرح استعدادیابی چمران ۱");
  });

  it("offers options by purpose, keeps inactive values for their records, and deletes unused paths", async () => {
    const { cookie } = await createUser("super_admin");
    const ch = (await call(create, { cookie, body: { name: "چمران ۱", kind: "talent", sortOrder: 2 } })).json.item;
    const app = (await call(create, { cookie, body: { name: "انتصابات", kind: "appointment", sortOrder: 1 } })).json.item;
    await call(create, { cookie, body: { name: "دوره‌های توسعه‌ای", kind: "development", sortOrder: 3 } });

    const labels = async (...args: Parameters<typeof entryPathOptions>) =>
      (await entryPathOptions(...args)).map((o) => o.label);
    expect(await labels([], "assessment")).toEqual(["انتصابات — انتصابات", "چمران ۱ — استعدادیابی"]);
    expect(await labels([], "learning")).toEqual([
      "چمران ۱ — استعدادیابی",
      "دوره‌های توسعه‌ای — توسعه و یادگیری",
    ]);

    const put = (id: string, body: object) => call(update, { method: "PUT", cookie, params: { id }, body });
    const res = await put(app.id, {
      name: "کانون انتصابات",
      kind: "appointment",
      status: "closed",
      isActive: false,
    });
    expect(res.json.item).toMatchObject({ name: "کانون انتصابات", status: "closed", isActive: false });
    expect((await put(app.id, { name: "چمران ۱", kind: "appointment" })).status).toBe(409);
    expect(await labels([], "assessment")).toEqual(["چمران ۱ — استعدادیابی"]);
    expect(await labels([app.id], "assessment")).toContain("کانون انتصابات — انتصابات (بسته‌شده) (غیرفعال)");

    expect((await call(getOne, { cookie, params: { id: ch.id } })).json.item.name).toBe("چمران ۱");
    expect((await call(remove, { method: "DELETE", cookie, params: { id: ch.id } })).status).toBe(200);
    expect((await call(getOne, { cookie, params: { id: ch.id } })).status).toBe(404);
    await expect(assertEntryPath(ch.id, "entryPathId")).rejects.toMatchObject({ status: 400 });
  });

  it("counts people per family × level, refuses narrowing below recorded assignments, and blocks deleting used paths", async () => {
    const { cookie } = await createUser("super_admin");
    const finance = await db.jobFamily.create({ data: { name: "مالی" } });
    const hr = await db.jobFamily.create({ data: { name: "منابع انسانی" } });
    const manager = await db.jobTitle.create({ data: { name: "مدیر مالی", familyId: finance.id, level: 2 } });
    const unit = await db.orgUnit.create({ data: { kind: "company", name: "شرکت الف" } });
    const post = await db.workPost.create({
      data: { orgUnitId: unit.id, jobTitleId: manager.id, capacity: 3 },
    });
    const path = (
      await call(create, {
        cookie,
        body: { name: "چمران ۱", kind: "talent", familyIds: [finance.id, hr.id] },
      })
    ).json.item;

    for (const firstName of ["علی", "مریم"]) {
      const p = await db.personProfile.create({ data: { firstName, lastName: "آزمایشی" } });
      const r = await call(createAssignment, {
        cookie,
        body: { personId: p.id, workPostId: post.id, entryPathId: path.id, effectiveFrom: "2025-01-01" },
      });
      expect(r.status, JSON.stringify(r.json)).toBe(201);
    }

    const item = (await call(getOne, { cookie, params: { id: path.id } })).json.item;
    expect(item.stats).toEqual({
      assignments: 2,
      people: 2,
      byFamily: [{ familyId: finance.id, familyName: "مالی", level: 2, levelLabel: "میانی", people: 2 }],
    });

    const put = (body: object) =>
      call(update, {
        method: "PUT",
        cookie,
        params: { id: path.id },
        body: { name: "چمران ۱", kind: "talent", ...body },
      });
    const narrowed = await put({ familyIds: [hr.id] });
    expect(narrowed.status).toBe(409);
    expect(narrowed.json.message).toContain("۲ انتصاب");
    expect((await put({ familyIds: [finance.id], levels: [1] })).status).toBe(409);
    expect((await put({ familyIds: [finance.id], levels: [2, 3] })).status).toBe(200);

    const del = await call(remove, { method: "DELETE", cookie, params: { id: path.id } });
    expect(del.status).toBe(409);
  });
});
