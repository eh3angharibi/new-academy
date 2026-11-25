import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { SelectOption } from "@/components/ui/select";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle, toPersianDigits } from "@/lib/normalize";
import { assertDistinctName } from "@/lib/unique";
import { bandsWithMax } from "./levels";
import type { RatingScaleDto, RatingScaleLevelDto, RatingScaleValues } from "./schema";

registerTableLabels({ rating_scales: "مقیاس‌های سطح‌بندی", rating_scale_levels: "سطوح مقیاس" });

const include = {
  levels: { orderBy: { sortOrder: "asc" } },
  _count: { select: { competencies: true } },
} as const;
type Row = Prisma.RatingScaleGetPayload<{ include: typeof include }>;

const ORDER: Prisma.RatingScaleOrderByWithRelationInput[] = [{ isDefault: "desc" }, { name: "asc" }];

/** Stored levels → DTOs low → high, each with the upper bound of its band. */
export const levelDtos = (levels: { id: string; title: string; sortOrder: number; minScore: number }[]) =>
  bandsWithMax(levels).map((l): RatingScaleLevelDto => ({
    id: l.id,
    title: l.title,
    sortOrder: l.sortOrder,
    minScore: l.minScore,
    maxScore: l.maxScore,
  }));

const toDto = (r: Row): RatingScaleDto => ({
  id: r.id,
  name: r.name,
  description: r.description,
  levels: levelDtos(r.levels),
  competencyCount: r._count.competencies,
  isDefault: r.isDefault,
  isActive: r.isActive,
  createdAt: r.createdAt.toISOString(),
  updatedAt: r.updatedAt.toISOString(),
});

/** Levels sorted low → high and numbered 1..n (sortOrder follows the score bands). */
const levelRows = (d: RatingScaleValues) =>
  [...d.levels]
    .sort((a, b) => a.minScore - b.minScore)
    .map((l, i) => ({ title: normalizeTitle(l.title), minScore: l.minScore, sortOrder: i + 1 }));

async function validate(d: RatingScaleValues, exceptId?: string) {
  const others = await db.ratingScale.findMany({
    where: exceptId ? { id: { not: exceptId } } : {},
    select: { name: true },
  });
  assertDistinctName(
    others.map((o) => o.name),
    normalizeTitle(d.name),
    `مقیاس «${d.name}» قبلاً ثبت شده است`,
  );
  const titles = d.levels.map((l) => normalizeTitle(l.title));
  titles.forEach((t, i) => {
    if (titles.indexOf(t) !== i) {
      throw badRequest("عنوان سطوح یک مقیاس نباید تکراری باشد", {
        [`levels.${i}.title`]: "این عنوان تکراری است",
      });
    }
  });
}

const getDto = async (id: string) => {
  const r = await db.ratingScale.findUnique({ where: { id }, include });
  return r ? toDto(r) : null;
};

/**
 * Saves a scale (D-801). The first scale is always the default; making a scale default clears
 * the previous one in the same transaction. The default cannot be un-defaulted directly (another
 * scale must take its place), so competencies without their own scale always resolve.
 */
async function save(d: RatingScaleValues, id?: string) {
  await validate(d, id);
  const data = {
    name: normalizeTitle(d.name),
    description: d.description?.trim() || null,
    isDefault: d.isDefault,
    isActive: d.isActive,
  };
  return db.$transaction(async (tx) => {
    if (id) {
      const before = await tx.ratingScale.findUnique({ where: { id }, select: { isDefault: true } });
      if (!before) throw notFound();
      if (before.isDefault && !d.isDefault) {
        throw conflict("این مقیاس پیش‌فرض است؛ برای تغییر، مقیاس دیگری را پیش‌فرض کنید", {
          isDefault: "مقیاس پیش‌فرض را از روی مقیاس جایگزین تغییر دهید",
        });
      }
    }
    if ((await tx.ratingScale.count({ where: id ? { id: { not: id } } : {} })) === 0) data.isDefault = true;
    if (data.isDefault && !data.isActive) {
      throw badRequest("مقیاس پیش‌فرض باید فعال باشد", { isActive: "مقیاس پیش‌فرض باید فعال باشد" });
    }
    if (data.isDefault) {
      await tx.ratingScale.updateMany({
        where: { isDefault: true, ...(id ? { id: { not: id } } : {}) },
        data: { isDefault: false },
      });
    }
    const levels = { create: levelRows(d) };
    const row = id
      ? await tx.ratingScale.update({
          where: { id },
          data: { ...data, levels: { deleteMany: {}, ...levels } },
        })
      : await tx.ratingScale.create({ data: { ...data, levels } });
    return row.id;
  });
}

export const ratingScaleService: CrudService<RatingScaleValues, RatingScaleValues, RatingScaleDto> = {
  /** `?active=1` limits to active scales. */
  async list(_user, query) {
    const rows = await db.ratingScale.findMany({
      where: query.get("active") === "1" ? { isActive: true } : {},
      include,
      orderBy: ORDER,
    });
    return rows.map(toDto);
  },

  async get(_user, id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    return getDto(id);
  },

  async create(_user, data) {
    return (await getDto(await save(data)))!;
  },

  async update(_user, id, data) {
    return (await getDto(await save(data, id)))!;
  },

  async remove(_user, id) {
    const r = await db.ratingScale.findUnique({
      where: { id },
      select: { isDefault: true, _count: { select: { competencies: true } } },
    });
    if (!r) throw notFound();
    if (r.isDefault) throw conflict("مقیاس پیش‌فرض حذف نمی‌شود؛ ابتدا مقیاس دیگری را پیش‌فرض کنید");
    if (r._count.competencies) {
      throw conflict(
        `${toPersianDigits(r._count.competencies)} شایستگی از این مقیاس استفاده می‌کنند؛ به‌جای حذف، آن را غیرفعال کنید`,
      );
    }
    await db.ratingScale.delete({ where: { id } });
  },
};

/** The default scale with its levels (null before any scale is defined). */
export const defaultScale = () =>
  db.ratingScale.findFirst({ where: { isDefault: true }, include: { levels: true } });

/** Active scales plus `keepId` (a record's current, possibly inactive, scale), default first. */
export async function ratingScaleOptions(keepId?: string | null): Promise<SelectOption[]> {
  const rows = await db.ratingScale.findMany({
    where: { OR: [{ isActive: true }, ...(keepId ? [{ id: keepId }] : [])] },
    include: { levels: { orderBy: { sortOrder: "asc" } } },
    orderBy: ORDER,
  });
  return rows.map((r) => ({
    value: r.id,
    label: `${r.name} (${r.levels.map((l) => l.title).join("، ")})${r.isActive ? "" : " (غیرفعال)"}`,
  }));
}

/** Field error unless `id` names an existing scale. */
export async function assertScale(id: string | null | undefined, field: string) {
  if (!id) return;
  if (!(await db.ratingScale.findUnique({ where: { id }, select: { id: true } }))) {
    throw badRequest("مقیاس انتخاب‌شده معتبر نیست", { [field]: "مقیاس انتخاب‌شده معتبر نیست" });
  }
}
