import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { isoDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { currentSeats } from "@/modules/assignments/service";
import { ANONYMOUS_VIEWER, canSee, type ContentViewer } from "./audience";
import { contentKindOf, PAGE_SIZE, type ContentKind, type ContentSort } from "./kinds";
import type { MyContentDto } from "./schema";
import { audienceOf } from "./service";

/**
 * The viewer as the audience rule sees it, built from the account's linked person record
 * (`ownPersonId`, D-1701): current primary seat → unit + ancestors, family, level; active cores.
 */
export async function contentViewer(personId: string | null): Promise<ContentViewer> {
  if (!personId) return ANONYMOUS_VIEWER;
  const [seat, cores] = await Promise.all([
    currentSeats([personId]).then((m) => m.get(personId) ?? null),
    db.coreMembership.findMany({ where: { personId, status: "active" }, select: { coreId: true } }),
  ]);
  const unitIds = new Set<string>();
  if (seat) {
    const units = await db.orgUnit.findMany({ select: { id: true, parentId: true } });
    const parent = new Map(units.map((u) => [u.id, u.parentId]));
    for (let u: string | null = seat.orgUnitId, n = 0; u && n < 50; u = parent.get(u) ?? null, n++)
      unitIds.add(u);
  }
  return {
    personId,
    unitIds,
    familyId: seat?.familyId ?? null,
    level: seat?.level ?? null,
    coreIds: new Set(cores.map((c) => c.coreId)),
  };
}

/** A database pre-filter that can only widen, never narrow, what `canSee` accepts. */
function candidates(v: ContentViewer): Prisma.SharedContentWhereInput {
  if (!v.personId) return { status: "published", audienceAll: true };
  return {
    status: "published",
    OR: [
      { audienceAll: true },
      { audiences: { some: { personId: v.personId } } },
      { audiences: { some: { coreId: { in: [...v.coreIds] } } } },
      { audiences: { some: { orgUnitId: { in: [...v.unitIds] } } } },
      ...(v.familyId ? [{ audiences: { some: { familyId: v.familyId } } }] : []),
      ...(v.level !== null ? [{ audiences: { some: { level: v.level } } }] : []),
    ],
  };
}

const select = {
  id: true,
  title: true,
  kind: true,
  summary: true,
  category: true,
  tags: true,
  author: true,
  publisher: true,
  publishedOn: true,
  issueNo: true,
  coverId: true,
  externalUrl: true,
  publishedAt: true,
  audienceAll: true,
  audiences: true,
  file: { select: { mimeType: true, size: true } },
} as const satisfies Prisma.SharedContentSelect;
type Row = Prisma.SharedContentGetPayload<{ select: typeof select }>;

const toMine = (r: Row): MyContentDto => ({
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
  hasCover: !!r.coverId,
  file: r.file,
  externalUrl: r.externalUrl,
});

/** Everything published that this viewer may see now (exact rule applied in memory). */
async function visible(v: ContentViewer): Promise<Row[]> {
  const rows = await db.sharedContent.findMany({ where: candidates(v), select });
  return rows.filter((r) => canSee(audienceOf(r), v));
}

export type MyContentQuery = {
  q?: string;
  kind?: string;
  category?: string;
  sort?: ContentSort;
  page?: number;
};

/** The «محتوا و انتشارات» tab: search, filters, sort and pages over the visible items. */
export async function listMyContent(v: ContentViewer, f: MyContentQuery) {
  const all = await visible(v);
  const q = f.q?.trim().toLowerCase();
  const filtered = all.filter(
    (r) =>
      (!q || r.title.toLowerCase().includes(q) || (r.summary ?? "").toLowerCase().includes(q)) &&
      (!f.kind || r.kind === f.kind) &&
      (!f.category || r.category === f.category),
  );
  const date = (r: Row) => (r.publishedOn ?? r.publishedAt ?? new Date(0)).getTime();
  filtered.sort((a, b) => (f.sort === "title" ? a.title.localeCompare(b.title, "fa") : date(b) - date(a)));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, f.page ?? 1), pages);
  return {
    items: filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(toMine),
    total: filtered.length,
    page,
    pages,
    kinds: [...new Set(all.map((r) => r.kind))],
    categories: [...new Set(all.flatMap((r) => (r.category ? [r.category] : [])))].sort((a, b) =>
      a.localeCompare(b, "fa"),
    ),
  };
}

/** One visible content with its upload ids, or null (draft, archived, or not in the audience). */
export async function myContentFiles(v: ContentViewer, id: string) {
  const r = await db.sharedContent.findFirst({
    where: { id, status: "published" },
    select: { ...select, fileId: true },
  });
  return r && canSee(audienceOf(r), v) ? { title: r.title, fileId: r.fileId, coverId: r.coverId } : null;
}

/** Counts a view or download (never throws: the file must still be served). */
export async function recordAccess(contentId: string, userId: string, action: "view" | "download") {
  try {
    await db.sharedContentAccess.create({ data: { contentId, userId, action } });
  } catch (e) {
    logger.error("shared_content.access_failed", e);
  }
}
