import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound, registerFieldLabels, registerTableLabels } from "@/lib/errors";
import { assertJobTitle } from "@/modules/job-titles/service";
import { isManagerialLevel, managementLevelLabel } from "@/modules/job-titles/levels";
import { postOccupants } from "@/modules/assignments/service";
import { orgUnitPaths } from "@/modules/org-units/service";
import type { WorkPostDto, WorkPostValues } from "./schema";

registerTableLabels({ work_posts: "پست‌های سازمانی" });
registerFieldLabels({ "work_posts.code": "کد پست" });

const include = {
  orgUnit: { select: { name: true } },
  jobTitle: { select: { name: true, level: true, family: { select: { name: true } } } },
} as const;
type Row = Prisma.WorkPostGetPayload<{ include: typeof include }>;

const ORDER: Prisma.WorkPostOrderByWithRelationInput[] = [
  { sortOrder: "asc" },
  { jobTitle: { level: "asc" } },
  { jobTitle: { name: "asc" } },
];

/** Drops the root («بنیاد») from long labels only when the path is deeper than two levels. */
const placeLabel = (path: string[]) => (path.length > 2 ? path.slice(1) : path).join(" / ");

function toDto(r: Row, paths: Map<string, string[]>, occupants: string[] = []): WorkPostDto {
  const path = paths.get(r.orgUnitId) ?? [r.orgUnit.name];
  return {
    id: r.id,
    orgUnitId: r.orgUnitId,
    orgUnitPath: path,
    orgUnitName: r.orgUnit.name,
    jobTitleId: r.jobTitleId,
    jobTitleName: r.jobTitle.name,
    familyName: r.jobTitle.family.name,
    level: r.jobTitle.level,
    levelLabel: managementLevelLabel(r.jobTitle.level),
    managerial: isManagerialLevel(r.jobTitle.level),
    displayLabel: `${r.jobTitle.name} — ${placeLabel(path)}`,
    code: r.code,
    capacity: r.capacity,
    occupants,
    isTarget: r.isTarget,
    notes: r.notes,
    sortOrder: r.sortOrder,
    isActive: r.isActive,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

async function validate(d: WorkPostValues, exceptId?: string) {
  if (!(await db.orgUnit.findUnique({ where: { id: d.orgUnitId }, select: { id: true } }))) {
    throw badRequest("واحد سازمانی معتبر نیست", { orgUnitId: "واحد انتخاب‌شده یافت نشد" });
  }
  await assertJobTitle(d.jobTitleId);
  const title = await db.jobTitle.findUniqueOrThrow({ where: { id: d.jobTitleId } });
  if (d.isTarget && !isManagerialLevel(title.level)) {
    const msg = "فقط پست‌های مدیریتی (ارشد، میانی، پایه) می‌توانند «سمت هدف» باشند";
    throw badRequest(msg, { isTarget: msg });
  }
  const dup = await db.workPost.findFirst({
    where: {
      orgUnitId: d.orgUnitId,
      jobTitleId: d.jobTitleId,
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
  });
  if (dup) {
    throw conflict(
      `«${title.name}» در این واحد قبلاً تعریف شده است؛ به‌جای پست تکراری ظرفیت آن را افزایش دهید`,
      {
        jobTitleId: "این عنوان در همین واحد تکراری است",
      },
    );
  }
}

const toData = (d: WorkPostValues) => ({ ...d, code: d.code?.trim() || null });

export const workPostService: CrudService<WorkPostValues, WorkPostValues, WorkPostDto> = {
  /** `?orgUnitId=` limits to the posts directly in one unit; `?jobTitleId=` to one title. */
  async list(_user, query) {
    const orgUnitId = query.get("orgUnitId");
    const jobTitleId = query.get("jobTitleId");
    const [rows, paths] = await Promise.all([
      db.workPost.findMany({
        where: { ...(orgUnitId ? { orgUnitId } : {}), ...(jobTitleId ? { jobTitleId } : {}) },
        include,
        orderBy: ORDER,
      }),
      orgUnitPaths(),
    ]);
    const occupants = await postOccupants(rows.map((r) => r.id));
    return rows.map((r) => toDto(r, paths, occupants.get(r.id)));
  },

  async get(_user, id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const r = await db.workPost.findUnique({ where: { id }, include });
    return r ? toDto(r, await orgUnitPaths(), (await postOccupants([id])).get(id)) : null;
  },

  async create(_user, data) {
    const values = toData(data);
    await validate(values);
    const r = await db.workPost.create({ data: values, include });
    return toDto(r, await orgUnitPaths());
  },

  async update(_user, id, data) {
    if (!(await db.workPost.findUnique({ where: { id }, select: { id: true } }))) throw notFound();
    const values = toData(data);
    await validate(values, id);
    const r = await db.workPost.update({ where: { id }, data: values, include });
    return toDto(r, await orgUnitPaths(), (await postOccupants([id])).get(id));
  },

  async remove(_user, id) {
    // Assignments reference posts with onDelete: Restrict → Persian 409 («اتصال فرد و شغل»).
    await db.workPost.delete({ where: { id } });
  },
};
