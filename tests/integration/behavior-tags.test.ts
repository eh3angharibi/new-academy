import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { DELETE as deleteTag, PUT as updateTag } from "@/app/api/admin/behavior-tags/[id]/route";
import { POST as createTag } from "@/app/api/admin/behavior-tags/route";
import { DELETE as deleteObservation } from "@/app/api/admin/people/[personId]/behavior-tags/[id]/route";
import { POST as recordTags } from "@/app/api/admin/people/[personId]/behavior-tags/route";
import { db } from "@/lib/db";
import { personTags } from "@/modules/behavior-tags/service";
import { call, createUser, freshDb } from "../support/api";

beforeEach(freshDb);

async function unitUser(slug: string, permission: string) {
  await db.role.create({ data: { slug, name: slug, permissionKeys: [permission] } });
  return createUser(slug);
}

const createPerson = () => db.personProfile.create({ data: { firstName: "مهدی", lastName: "احمدی" } });

describe("behavior tags", () => {
  it("protects definitions and observations with the existing unit permissions", async () => {
    const hr = await unitUser("hr_staff", "admin.hr_core");
    const learning = await unitUser("learning_staff", "admin.learning_development");
    const viewer = await createUser("viewer");
    const person = await createPerson();
    const body = { name: "پیگیر" };
    expect((await call(createTag, { body })).status).toBe(401);
    expect((await call(createTag, { cookie: learning.cookie, body })).status).toBe(403);
    const created = await call(createTag, { cookie: hr.cookie, body });
    expect(created.status).toBe(201);
    expect(created.json.item).toMatchObject({ color: "#0f766e", category: null });
    const tagIds = [created.json.item.id];
    const post = (cookie: string, source: string, personId = person.id) =>
      call(recordTags, { cookie, body: { source, tagIds }, params: { personId } });

    expect((await post(viewer.cookie, "hr")).status).toBe(403);
    expect((await post(learning.cookie, "assessment")).status).toBe(403);
    expect((await post(learning.cookie, "learning", randomUUID())).status).toBe(404);
    expect((await post(learning.cookie, "learning")).status).toBe(200);
    const assignment = await db.personBehaviorTag.findFirstOrThrow();
    expect(assignment).toMatchObject({ recordedById: learning.user.id, source: "learning" });
    const remove = (cookie: string, personId = person.id) =>
      call(deleteObservation, { cookie, method: "DELETE", params: { personId, id: assignment.id } });
    expect((await remove(hr.cookie)).status).toBe(403);
    expect((await remove(learning.cookie, (await createPerson()).id)).status).toBe(404);
    expect((await remove(learning.cookie)).status).toBe(200);
    expect(await db.personBehaviorTag.count()).toBe(0);
  });

  it("stores custom colors and reuses category labels across spelling variants", async () => {
    const { cookie } = await createUser("super_admin");
    const create = (body: object) => call(createTag, { cookie, body });
    const update = (id: string, body: object) =>
      call(updateTag, { cookie, method: "PUT", params: { id }, body });
    expect((await create({ name: "پیگیر", color: "red" })).status).toBe(400);
    const first = await create({ name: "پیگیر", color: "#A20147", category: "  كار تیمی  " });
    expect(first.status).toBe(201);
    expect(first.json.item).toMatchObject({ color: "#a20147", category: "کار تیمی" });
    const second = await create({ name: "همکار", category: "کار‌تیمی" });
    expect(second.json.item.category).toBe("کار تیمی");
    expect((await update(first.json.item.id, { name: "منظم" })).json.item).toMatchObject({
      color: "#a20147",
      category: "کار تیمی",
    });
    expect((await update(first.json.item.id, { name: "منظم", category: "" })).json.item.category).toBeNull();
  });

  it("deduplicates definitions and concurrent observations while retaining independent unit records", async () => {
    const { cookie } = await createUser("super_admin");
    const create = (name: string) => call(createTag, { cookie, body: { name } });
    const results = await Promise.all([create("پيگیر ۱"), create("پیگیر 1")]);
    expect(results.map(({ status }) => status).sort()).toEqual([201, 409]);
    const tagId = results.find(({ status }) => status === 201)!.json.item.id;
    const second = (await create("مسئولیت‌پذیر")).json.item.id;
    const { id: personId } = await createPerson();
    const post = (source: string, tagIds: string[]) =>
      call(recordTags, { cookie, body: { source, tagIds }, params: { personId } });
    expect((await post("assessment", [tagId, randomUUID()])).status).toBe(400);
    expect(await db.personBehaviorTag.count()).toBe(0);
    const recorded = await Promise.all([
      post("assessment", [tagId, second]),
      post("assessment", [tagId, tagId]),
      post("organizing", [tagId]),
    ]);
    expect(recorded.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect(await db.personBehaviorTag.count()).toBe(3);
    expect(await db.adminChangeLog.count({ where: { resource: "person_behavior_tag" } })).toBe(3);
    const deletion = await call(deleteTag, { cookie, method: "DELETE", params: { id: tagId } });
    expect(deletion.status).toBe(409);

    const edit = await call(updateTag, {
      cookie,
      method: "PUT",
      params: { id: tagId },
      body: { name: "پیگیر", isActive: false },
    });
    expect(edit.status).toBe(200);
    expect((await post("hr", [tagId])).status).toBe(400);
    const { observed, active } = await personTags(personId);
    expect(active.map(({ id }) => id)).toEqual([second]);
    const tag = observed.find(({ id }) => id === tagId);
    expect(tag).toMatchObject({ name: "پیگیر", isActive: false });
    expect(tag?.assignments.map(({ source }) => source)).toEqual(["assessment", "organizing"]);

    await db.personProfile.delete({ where: { id: personId } });
    expect(await db.personBehaviorTag.count()).toBe(0);
    expect((await call(deleteTag, { cookie, method: "DELETE", params: { id: tagId } })).status).toBe(200);
  });
});
