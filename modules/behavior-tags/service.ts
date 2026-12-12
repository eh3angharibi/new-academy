import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { can } from "@/lib/access";
import { logAdminChange } from "@/lib/audit";
import type { CurrentUser } from "@/lib/auth/session";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { badRequest, conflict, registerTableLabels } from "@/lib/errors";
import { normalizeTitle, searchKey } from "@/lib/normalize";
import { fullName } from "@/lib/utils";
import { TAG_SOURCE_PERMISSIONS, TAG_SOURCES, type TagSource } from "./access";
import type { BehaviorTagDto, BehaviorTagValues } from "./schema";

registerTableLabels({ person_behavior_tags: "برچسب‌های رفتاری افراد" });

const tagFields = { id: true, name: true, color: true, category: true, isActive: true } as const;
const byName = [{ name: "asc" }, { id: "asc" }] as const;

async function tagData({ name, color, category, isActive }: BehaviorTagValues) {
  const categoryKey = searchKey(category);
  const categories = categoryKey ? await behaviorTagCategories() : [];
  const existing = categories.find((value) => searchKey(value) === categoryKey);
  return {
    name: normalizeTitle(name),
    nameKey: searchKey(name),
    color,
    category:
      category === undefined
        ? undefined
        : (existing ?? (category && categoryKey ? normalizeTitle(category) : null)),
    isActive,
  };
}

async function saveTag(save: () => Promise<BehaviorTagDto>) {
  try {
    return await save();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw conflict("این برچسب قبلاً تعریف شده است", { name: "نام برچسب تکراری است" });
    }
    throw error;
  }
}

export const behaviorTagService: CrudService<BehaviorTagValues, BehaviorTagValues, BehaviorTagDto> = {
  list: () => db.behaviorTag.findMany({ select: tagFields, orderBy: [...byName] }),
  get: (_user, id) => db.behaviorTag.findUnique({ where: { id }, select: tagFields }),
  async create(_user, data) {
    const values = await tagData(data);
    return saveTag(() => db.behaviorTag.create({ data: values, select: tagFields }));
  },
  async update(_user, id, data) {
    const values = await tagData(data);
    return saveTag(() => db.behaviorTag.update({ where: { id }, data: values, select: tagFields }));
  },
  async remove(_user, id) {
    await db.behaviorTag.delete({ where: { id } });
  },
};

export async function behaviorTagCategories() {
  const rows = await db.behaviorTag.findMany({
    where: { category: { not: null } },
    distinct: ["category"],
    select: { category: true },
    orderBy: { category: "asc" },
  });
  return rows.flatMap(({ category }) => (category ? [category] : []));
}

export function allowedTagSources(user: CurrentUser) {
  return TAG_SOURCES.filter((source) => can(user, TAG_SOURCE_PERMISSIONS[source]));
}

export async function personTags(personId: string) {
  const [observed, active] = await Promise.all([
    db.behaviorTag.findMany({
      where: { assignments: { some: { personId } } },
      select: {
        ...tagFields,
        assignments: {
          where: { personId },
          select: { id: true, source: true },
          orderBy: { source: "asc" },
        },
      },
      orderBy: [...byName],
    }),
    db.behaviorTag.findMany({ where: { isActive: true }, select: tagFields, orderBy: [...byName] }),
  ]);
  return { observed, active };
}

export async function recordTags(
  personId: string,
  source: TagSource,
  requestedIds: string[],
  actor: CurrentUser,
) {
  const ids = [...new Set(requestedIds.map((id) => id.toLowerCase()))].sort();
  const inserted = await db.$transaction(async (tx) => {
    // Keep definitions active until the insert commits, including during concurrent edits.
    const tags = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM behavior_tags
      WHERE is_active AND id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))})
      ORDER BY id FOR SHARE
    `;
    if (tags.length !== ids.length) {
      throw badRequest("یک یا چند برچسب برای ثبت در دسترس نیست", {
        tagIds: "فقط برچسب‌های فعال را انتخاب کنید",
      });
    }
    return tx.personBehaviorTag.createManyAndReturn({
      data: ids.map((tagId) => ({ personId, tagId, source, recordedById: actor.id })),
      skipDuplicates: true,
      select: { id: true, tagId: true },
    });
  });
  await Promise.all(
    inserted.map(({ id, tagId }) =>
      logAdminChange({
        actor,
        action: "create",
        resource: "person_behavior_tag",
        resourceId: id,
        metadata: { personId, tagId, source },
      }),
    ),
  );
  return inserted.length;
}

export async function removeRecordedTag(
  assignment: { id: string; personId: string; tagId: string; source: TagSource },
  actor: CurrentUser,
) {
  const { id, personId, tagId, source } = assignment;
  const { count } = await db.personBehaviorTag.deleteMany({ where: { id, personId } });
  if (count) {
    await logAdminChange({
      actor,
      action: "delete",
      resource: "person_behavior_tag",
      resourceId: id,
      metadata: { personId, tagId, source },
    });
  }
}

// The shared picker needs only the name and profile record number.
export async function tagPeopleOptions() {
  const people = await db.personProfile.findMany({
    select: { id: true, firstName: true, lastName: true, rowNo: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }, { rowNo: "asc" }],
  });
  return people.map((person) => ({ value: person.id, label: `${fullName(person)} · ${person.rowNo}` }));
}
