import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { SelectOption } from "@/components/ui/select";
import type { CurrentUser } from "@/lib/auth/session";
import type { CrudService } from "@/lib/crud";
import { isoDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle, toPersianDigits } from "@/lib/normalize";
import { assertAttachableUpload, dropUploads, toUploadDto } from "@/lib/uploads";
import { fullName } from "@/lib/utils";
import { managementLevelLabel } from "@/modules/job-titles/levels";
import { orgUnitPaths } from "@/modules/org-units/service";
import { hasAudience, type Audience } from "./audience";
import {
  CONTENT_ACTIONS,
  CONTENT_COVER_MIMES,
  CONTENT_FILE_MIMES,
  contentKindOf,
  contentStatusOf,
  type ContentAction,
  type ContentKind,
  type ContentStatus,
} from "./kinds";
import type { AudienceDto, ContentDto, ContentValues } from "./schema";

registerTableLabels({
  shared_contents: "محتوا و انتشارات",
  shared_content_audiences: "مخاطبان محتوا",
  shared_content_accesses: "آمار مشاهده‌ی محتوا",
});

export const contentInclude = {
  cover: true,
  file: true,
  createdBy: { select: { firstName: true, lastName: true } },
  audiences: {
    include: {
      orgUnit: { select: { id: true, name: true } },
      family: { select: { id: true, name: true } },
      person: { select: { id: true, firstName: true, lastName: true } },
      core: { select: { id: true, title: true } },
    },
  },
} as const satisfies Prisma.SharedContentInclude;
type Row = Prisma.SharedContentGetPayload<{ include: typeof contentInclude }>;

/** The audience lists of a row (ids only) for the visibility rule. */
type AudienceRow = {
  kind: string;
  orgUnitId: string | null;
  familyId: string | null;
  level: number | null;
  personId: string | null;
  coreId: string | null;
};

export function audienceOf(r: { audienceAll: boolean; audiences: AudienceRow[] }): Audience {
  const of = (k: string) => r.audiences.filter((a) => a.kind === k);
  return {
    all: r.audienceAll,
    unitIds: of("unit").map((a) => a.orgUnitId!),
    familyIds: of("family").map((a) => a.familyId!),
    levels: of("level").map((a) => a.level!),
    personIds: of("person").map((a) => a.personId!),
    coreIds: of("core").map((a) => a.coreId!),
  };
}

function audienceDto(r: Row, paths: Map<string, string[]>): AudienceDto {
  const of = (k: string) => r.audiences.filter((a) => a.kind === k);
  return {
    all: r.audienceAll,
    units: of("unit").map((a) => ({
      id: a.orgUnitId!,
      label: (paths.get(a.orgUnitId!) ?? [a.orgUnit?.name ?? ""]).join(" / "),
    })),
    families: of("family").map((a) => ({ id: a.familyId!, label: a.family?.name ?? "" })),
    levels: of("level").map((a) => ({ id: a.level!, label: managementLevelLabel(a.level!) })),
    people: of("person").map((a) => ({ id: a.personId!, label: a.person ? fullName(a.person) : "" })),
    cores: of("core").map((a) => ({ id: a.coreId!, label: a.core?.title ?? "" })),
  };
}

function summarize(a: AudienceDto): string {
  if (a.all) return "همه‌ی کاربران پنل شخصی";
  const parts = [
    [a.units.length, "هلدینگ/شرکت"],
    [a.families.length, "گروه شغلی"],
    [a.levels.length, "سطح"],
    [a.people.length, "فرد"],
    [a.cores.length, "هسته"],
  ]
    .filter(([n]) => (n as number) > 0)
    .map(([n, l]) => `${toPersianDigits(n as number)} ${l}`);
  return parts.join(" · ") || "تعیین نشده";
}

type Stats = Map<string, { views: number; downloads: number }>;

async function statsOf(ids: string[]): Promise<Stats> {
  const rows = ids.length
    ? await db.sharedContentAccess.groupBy({
        by: ["contentId", "action"],
        where: { contentId: { in: ids } },
        _count: true,
      })
    : [];
  const out: Stats = new Map();
  for (const r of rows) {
    const s = out.get(r.contentId) ?? { views: 0, downloads: 0 };
    if (r.action === "view") s.views = r._count;
    else s.downloads = r._count;
    out.set(r.contentId, s);
  }
  return out;
}

function toDto(r: Row, paths: Map<string, string[]>, stats: Stats): ContentDto {
  const audience = audienceDto(r, paths);
  return {
    id: r.id,
    title: r.title,
    kind: r.kind as ContentKind,
    kindLabel: contentKindOf(r.kind).label,
    summary: r.summary,
    category: r.category,
    tags: r.tags,
    author: r.author,
    publisher: r.publisher,
    publishedOn: isoDate(r.publishedOn),
    issueNo: r.issueNo,
    cover: r.cover ? toUploadDto(r.cover) : null,
    file: r.file ? toUploadDto(r.file) : null,
    externalUrl: r.externalUrl,
    status: r.status as ContentStatus,
    statusLabel: contentStatusOf(r.status).label,
    audience,
    audienceSummary: summarize(audience),
    publishedAt: r.publishedAt?.toISOString() ?? null,
    archivedAt: r.archivedAt?.toISOString() ?? null,
    stats: stats.get(r.id) ?? { views: 0, downloads: 0 },
    createdBy: r.createdBy ? fullName(r.createdBy) : null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

async function toDtos(rows: Row[]) {
  const [paths, stats] = await Promise.all([orgUnitPaths(), statsOf(rows.map((r) => r.id))]);
  return rows.map((r) => toDto(r, paths, stats));
}

export async function getContentDto(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await db.sharedContent.findUnique({ where: { id }, include: contentInclude });
  return r ? (await toDtos([r]))[0]! : null;
}

const uniq = <T>(l: T[]) => [...new Set(l)];

/** Every audience target must exist; units must be holdings or companies. */
async function validate(
  actor: CurrentUser,
  d: ContentValues,
  current?: { coverId: string | null; fileId: string | null },
) {
  const check = async (count: Promise<number>, ids: string[], field: string, msg: string) => {
    if (ids.length && (await count) !== ids.length) throw badRequest(msg, { [field]: msg });
  };
  const unitIds = uniq(d.unitIds);
  const familyIds = uniq(d.familyIds);
  const personIds = uniq(d.personIds);
  const coreIds = uniq(d.coreIds);
  await Promise.all([
    check(
      db.orgUnit.count({ where: { id: { in: unitIds }, kind: { in: ["holding", "company"] } } }),
      unitIds,
      "unitIds",
      "هلدینگ یا شرکت انتخاب‌شده معتبر نیست",
    ),
    check(
      db.jobFamily.count({ where: { id: { in: familyIds } } }),
      familyIds,
      "familyIds",
      "گروه شغلی معتبر نیست",
    ),
    check(
      db.personProfile.count({ where: { id: { in: personIds } } }),
      personIds,
      "personIds",
      "فرد انتخاب‌شده معتبر نیست",
    ),
    check(
      db.expertCore.count({ where: { id: { in: coreIds } } }),
      coreIds,
      "coreIds",
      "هسته‌ی انتخاب‌شده معتبر نیست",
    ),
    assertAttachableUpload(actor, d.fileId, CONTENT_FILE_MIMES, "fileId", current?.fileId),
    assertAttachableUpload(actor, d.coverId, CONTENT_COVER_MIMES, "coverId", current?.coverId),
  ]);
  return { unitIds, familyIds, personIds, coreIds, levels: uniq(d.levels) };
}

function data(d: ContentValues) {
  return {
    title: normalizeTitle(d.title),
    kind: d.kind,
    summary: d.summary,
    category: d.category ? normalizeTitle(d.category) : null,
    tags: uniq(d.tags.map(normalizeTitle)),
    author: d.author,
    publisher: d.publisher,
    publishedOn: d.publishedOn,
    issueNo: d.issueNo,
    coverId: d.coverId,
    fileId: d.fileId,
    externalUrl: d.externalUrl,
    audienceAll: d.audienceAll,
  };
}

function audienceRows(a: Awaited<ReturnType<typeof validate>>) {
  return [
    ...a.unitIds.map((orgUnitId) => ({ kind: "unit", orgUnitId })),
    ...a.familyIds.map((familyId) => ({ kind: "family", familyId })),
    ...a.levels.map((level) => ({ kind: "level", level })),
    ...a.personIds.map((personId) => ({ kind: "person", personId })),
    ...a.coreIds.map((coreId) => ({ kind: "core", coreId })),
  ];
}

/** A published content must keep an audience and something to open (D-1903, D-1904). */
function assertPublishable(
  d: { audienceAll: boolean; fileId: string | null; externalUrl: string | null },
  a: Audience,
) {
  if (!hasAudience({ ...a, all: d.audienceAll })) {
    throw badRequest("پیش از انتشار مخاطب را مشخص کنید («همه» یا دست‌کم یک گروه یا فرد)", {
      audienceAll: "مخاطب تعیین نشده است",
    });
  }
  if (!d.fileId && !d.externalUrl) {
    throw badRequest("محتوای منتشرشده باید فایل یا نشانی وب داشته باشد", {
      fileId: "فایل یا نشانی وب لازم است",
    });
  }
}

export const contentService: CrudService<ContentValues, ContentValues, ContentDto> = {
  /** `?status=` narrows the list. */
  async list(_user, query) {
    const status = query.get("status");
    const rows = await db.sharedContent.findMany({
      where: status ? { status } : {},
      include: contentInclude,
      orderBy: [{ updatedAt: "desc" }],
    });
    return toDtos(rows);
  },
  async get(_user, id) {
    return getContentDto(id);
  },
  /** New content is always a draft (D-1901). */
  async create(user, values) {
    const a = await validate(user, values);
    const r = await db.sharedContent.create({
      data: {
        ...data(values),
        status: "draft",
        createdById: user.id,
        audiences: { create: audienceRows(a) },
      },
    });
    return (await getContentDto(r.id))!;
  },
  async update(user, id, values) {
    const before = await db.sharedContent.findUnique({
      where: { id },
      select: { status: true, coverId: true, fileId: true },
    });
    if (!before) throw notFound();
    const a = await validate(user, values, before);
    const d = data(values);
    if (before.status === "published") assertPublishable(d, { ...a, all: d.audienceAll });
    await db.$transaction([
      db.sharedContentAudience.deleteMany({ where: { contentId: id } }),
      db.sharedContent.update({ where: { id }, data: { ...d, audiences: { create: audienceRows(a) } } }),
    ]);
    await dropUploads([
      before.coverId !== d.coverId ? before.coverId : null,
      before.fileId !== d.fileId ? before.fileId : null,
    ]);
    return (await getContentDto(id))!;
  },
  /** Only a never-published draft is deleted; anything published once is archived instead. */
  async remove(_user, id) {
    const r = await db.sharedContent.findUnique({
      where: { id },
      select: { publishedAt: true, coverId: true, fileId: true },
    });
    if (!r) throw notFound();
    if (r.publishedAt) throw badRequest("محتوایی که منتشر شده حذف نمی‌شود؛ آن را بایگانی کنید");
    await db.sharedContent.delete({ where: { id } });
    await dropUploads([r.coverId, r.fileId]);
  },
};

/** Publish, unpublish, archive or restore (D-1901). Returns the new status label. */
export async function changeStatus(id: string, action: ContentAction) {
  const r = await db.sharedContent.findUnique({ where: { id }, include: { audiences: true } });
  if (!r) throw notFound();
  const step = CONTENT_ACTIONS[action];
  if (!(step.from as readonly string[]).includes(r.status)) {
    throw badRequest(`«${step.label}» برای محتوای ${contentStatusOf(r.status).label} ممکن نیست`);
  }
  if (step.to === "published") assertPublishable(r, audienceOf(r));
  const now = new Date();
  // Conditional update: a concurrent change makes it a no-op instead of a wrong transition.
  const done = await db.sharedContent.updateMany({
    where: { id, status: r.status },
    data: {
      status: step.to,
      archivedAt: step.to === "archived" ? now : null,
      ...(step.to === "published" && !r.publishedAt ? { publishedAt: now } : {}),
    },
  });
  if (!done.count) throw badRequest("وضعیت محتوا هم‌زمان تغییر کرده است؛ صفحه را تازه کنید");
  return { title: r.title, from: r.status, to: step.to };
}

/** Holdings and companies («مسیر کامل») for the audience picker. */
export async function audienceUnitOptions(): Promise<SelectOption[]> {
  const [units, paths] = await Promise.all([
    db.orgUnit.findMany({
      where: { kind: { in: ["holding", "company"] } },
      select: { id: true, isActive: true },
    }),
    orgUnitPaths(),
  ]);
  return units
    .map((u) => ({
      value: u.id,
      label: `${(paths.get(u.id) ?? []).join(" / ")}${u.isActive ? "" : " (غیرفعال)"}`,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, "fa"));
}

/** Upload ids of a content (admin preview of its own files). */
export async function contentFileIds(id: string) {
  return db.sharedContent.findUnique({ where: { id }, select: { coverId: true, fileId: true, title: true } });
}
