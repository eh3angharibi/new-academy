import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { SelectOption } from "@/components/ui/select";
import type { CrudService } from "@/lib/crud";
import { isoDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound, registerTableLabels } from "@/lib/errors";
import { normalizeTitle } from "@/lib/normalize";
import { fullName } from "@/lib/utils";
import { competencyCategoryOf, type CompetencyCategory } from "@/modules/competencies/categories";
import type { AssessorDto, AssessorValues } from "./schema";

registerTableLabels({ assessors: "بانک ارزیابان" });

const include = {
  user: { select: { id: true, firstName: true, lastName: true, mobile: true } },
  person: { select: { id: true, firstName: true, lastName: true } },
  _count: { select: { centers: true, candidates: true } },
} as const;
type Row = Prisma.AssessorGetPayload<{ include: typeof include }>;

const ORDER: Prisma.AssessorOrderByWithRelationInput[] = [{ lastName: "asc" }, { firstName: "asc" }];

function toDto(r: Row): AssessorDto {
  const expertise = r.expertise.map((e) => competencyCategoryOf(e).value as CompetencyCategory);
  return {
    id: r.id,
    firstName: r.firstName,
    lastName: r.lastName,
    fullName: fullName(r),
    mobile: r.mobile,
    isExternal: r.isExternal,
    organization: r.organization,
    expertise,
    expertiseLabels: expertise.map((e) => competencyCategoryOf(e).label),
    psychApprovedAt: isoDate(r.psychApprovedAt),
    psychPending: expertise.includes("psychological") && !r.psychApprovedAt,
    user: r.user ? { id: r.user.id, fullName: fullName(r.user), mobile: r.user.mobile } : null,
    person: r.person ? { id: r.person.id, fullName: fullName(r.person) } : null,
    notes: r.notes,
    stats: { centers: r._count.centers, candidates: r._count.candidates },
    isActive: r.isActive,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

const toData = (d: AssessorValues) => ({
  firstName: normalizeTitle(d.firstName),
  lastName: normalizeTitle(d.lastName),
  mobile: d.mobile,
  isExternal: d.isExternal,
  organization: d.organization ? normalizeTitle(d.organization) : null,
  expertise: [...new Set(d.expertise)],
  psychApprovedAt: d.psychApprovedAt,
  userId: d.userId,
  personId: d.personId,
  notes: d.notes?.trim() || null,
  isActive: d.isActive,
});

/** Linked user and person must exist and not belong to another assessor (also UNIQUE in DB). */
async function validate(d: ReturnType<typeof toData>, exceptId?: string) {
  const other = { ...(exceptId ? { id: { not: exceptId } } : {}) };
  if (d.mobile && (await db.assessor.count({ where: { ...other, mobile: d.mobile } }))) {
    throw conflict("ارزیابی با این شماره موبایل ثبت شده است", { mobile: "این مقدار تکراری است" });
  }
  if (d.userId) {
    if (!(await db.user.findUnique({ where: { id: d.userId }, select: { id: true } }))) {
      throw badRequest("کاربر انتخاب‌شده معتبر نیست", { userId: "گزینه‌ی انتخاب‌شده معتبر نیست" });
    }
    if (await db.assessor.count({ where: { ...other, userId: d.userId } })) {
      throw conflict("این حساب کاربری به ارزیاب دیگری وصل است", { userId: "تکراری" });
    }
  }
  if (d.personId) {
    if (!(await db.personProfile.findUnique({ where: { id: d.personId }, select: { id: true } }))) {
      throw badRequest("فرد انتخاب‌شده معتبر نیست", { personId: "گزینه‌ی انتخاب‌شده معتبر نیست" });
    }
    if (await db.assessor.count({ where: { ...other, personId: d.personId } })) {
      throw conflict("این پرونده به ارزیاب دیگری وصل است", { personId: "تکراری" });
    }
  }
}

const getDto = async (id: string) => {
  const r = await db.assessor.findUnique({ where: { id }, include });
  return r ? toDto(r) : null;
};

export const assessorService: CrudService<AssessorValues, AssessorValues, AssessorDto> = {
  /** `?active=1` limits to active assessors. */
  async list(_user, query) {
    const rows = await db.assessor.findMany({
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

  async create(_user, values) {
    const data = toData(values);
    await validate(data);
    const r = await db.assessor.create({ data });
    return (await getDto(r.id))!;
  },

  async update(_user, id, values) {
    if (!(await db.assessor.findUnique({ where: { id }, select: { id: true } }))) throw notFound();
    const data = toData(values);
    await validate(data, id);
    await db.assessor.update({ where: { id }, data });
    return (await getDto(id))!;
  },

  async remove(_user, id) {
    // Centre teams, candidate assignments and reviews reference assessors with Restrict.
    await db.assessor.delete({ where: { id } });
  },
};

/** «نام — سازمان» options: active assessors plus `keepIds`. */
export async function assessorOptions(keepIds: string[] = []): Promise<SelectOption[]> {
  const rows = await db.assessor.findMany({
    where: { OR: [{ isActive: true }, ...(keepIds.length ? [{ id: { in: keepIds } }] : [])] },
    orderBy: ORDER,
  });
  return rows.map((r) => ({
    value: r.id,
    label: `${fullName(r)}${r.organization ? ` — ${r.organization}` : r.isExternal ? " — خارجی" : ""}${r.isActive ? "" : " (غیرفعال)"}`,
  }));
}

/** Users with the assessor role (plus the current link) for the «حساب کاربری» picker. */
export async function assessorUserOptions(keepId?: string | null): Promise<SelectOption[]> {
  const rows = await db.user.findMany({
    where: { OR: [{ roleSlug: "assessor", isActive: true }, ...(keepId ? [{ id: keepId }] : [])] },
    select: { id: true, firstName: true, lastName: true, mobile: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });
  return rows.map((u) => ({ value: u.id, label: `${fullName(u)} — ${u.mobile}` }));
}
