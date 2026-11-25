import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { db } from "@/lib/db";
import { notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle } from "@/lib/normalize";
import { assertDistinctName } from "@/lib/unique";
import { assertScale, defaultScale, levelDtos } from "@/modules/rating-scales/service";
import { type CompetencyCategory, type ScoringMode, competencyCategoryOf, scoringModeOf } from "./categories";
import type { CompetencyDto, CompetencyValues } from "./schema";

registerTableLabels({ competencies: "شایستگی‌ها", competency_indicators: "شاخص‌های رفتاری" });

const include = {
  indicators: { orderBy: { sortOrder: "asc" } },
  scale: { include: { levels: true } },
} as const;
type Row = Prisma.CompetencyGetPayload<{ include: typeof include }>;
type Scale = NonNullable<Row["scale"]>;

const ORDER: Prisma.CompetencyOrderByWithRelationInput[] = [{ sortOrder: "asc" }, { name: "asc" }];

/** `fallback` is the default scale, used when the competency has no scale of its own. */
function toDto(r: Row, fallback: Scale | null): CompetencyDto {
  const s = r.scale ?? fallback;
  return {
    id: r.id,
    name: r.name,
    code: r.code,
    category: competencyCategoryOf(r.category).value as CompetencyCategory,
    categoryLabel: competencyCategoryOf(r.category).label,
    scoring: scoringModeOf(r.scoring).value as ScoringMode,
    scoringLabel: scoringModeOf(r.scoring).label,
    scaleId: r.scaleId,
    scale: s ? { id: s.id, name: s.name, isDefault: s.isDefault, levels: levelDtos(s.levels) } : null,
    description: r.description,
    indicators: r.indicators.map((i) => i.text),
    sortOrder: r.sortOrder,
    isActive: r.isActive,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

const toData = (d: CompetencyValues) => ({
  name: normalizeTitle(d.name),
  code: d.code ? normalizeTitle(d.code) : null,
  category: d.category,
  scoring: d.scoring,
  scaleId: d.scaleId,
  description: d.description?.trim() || null,
  sortOrder: d.sortOrder,
  isActive: d.isActive,
});

/** Non-empty indicators numbered in the order given. */
const indicatorRows = (d: CompetencyValues) =>
  d.indicators
    .map((i) => i.text.trim())
    .filter(Boolean)
    .map((text, i) => ({ text, sortOrder: i + 1 }));

async function validate(d: ReturnType<typeof toData>, exceptId?: string) {
  const others = await db.competency.findMany({
    where: exceptId ? { id: { not: exceptId } } : {},
    select: { name: true, code: true },
  });
  assertDistinctName(
    others.map((o) => o.name),
    d.name,
    `شایستگی «${d.name}» قبلاً ثبت شده است`,
  );
  if (d.code) {
    assertDistinctName(
      others.flatMap((o) => (o.code ? [o.code] : [])),
      d.code,
      `کد «${d.code}» برای شایستگی دیگری ثبت شده است`,
      "code",
    );
  }
  await assertScale(d.scaleId, "scaleId");
}

async function getDto(id: string) {
  const [r, fallback] = await Promise.all([
    db.competency.findUnique({ where: { id }, include }),
    defaultScale(),
  ]);
  return r ? toDto(r, fallback) : null;
}

export const competencyService: CrudService<CompetencyValues, CompetencyValues, CompetencyDto> = {
  /** `?active=1` limits to active items; `?category=` filters. */
  async list(_user, query) {
    const category = query.get("category");
    const [rows, fallback] = await Promise.all([
      db.competency.findMany({
        where: {
          ...(query.get("active") === "1" ? { isActive: true } : {}),
          ...(category ? { category } : {}),
        },
        include,
        orderBy: ORDER,
      }),
      defaultScale(),
    ]);
    return rows.map((r) => toDto(r, fallback));
  },

  async get(_user, id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    return getDto(id);
  },

  async create(_user, data) {
    const values = toData(data);
    await validate(values);
    const row = await db.competency.create({
      data: { ...values, indicators: { create: indicatorRows(data) } },
    });
    return (await getDto(row.id))!;
  },

  async update(_user, id, data) {
    if (!(await db.competency.findUnique({ where: { id }, select: { id: true } }))) throw notFound();
    const values = toData(data);
    await validate(values, id);
    await db.competency.update({
      where: { id },
      data: { ...values, indicators: { deleteMany: {}, create: indicatorRows(data) } },
    });
    return (await getDto(id))!;
  },

  async remove(_user, id) {
    // Competency models and assessment results (6b, 7) will reference competencies with
    // onDelete: Restrict; toAppError maps that FK violation to a Persian 409.
    await db.competency.delete({ where: { id } });
  },
};
