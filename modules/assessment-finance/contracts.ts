import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CurrentUser } from "@/lib/auth/session";
import type { CrudService } from "@/lib/crud";
import { isoDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound, registerTableLabels } from "@/lib/errors";
import { DOCUMENT_MIMES, IMAGE_MIMES } from "@/lib/file-types";
import { assertAttachableUpload, dropUploads, toUploadDto } from "@/lib/uploads";
import { contractStatusOf, currencyOf, type ContractStatus, type Currency } from "./kinds";
import type { ContractDto, ContractValues } from "./schema";

registerTableLabels({
  assessment_contracts: "قراردادهای کانون",
  assessment_contract_centers: "کانون‌های تحت پوشش قرارداد",
  assessment_center_costs: "هزینه‌های کانون",
  assessment_cost_shares: "سهم افراد از هزینه‌ی مشترک",
});

/** Contract documents: PDF / Word and scanned images. */
export const CONTRACT_FILE_MIMES = [...DOCUMENT_MIMES, ...IMAGE_MIMES];

const include = {
  centers: { orderBy: { sortOrder: "asc" }, include: { center: { select: { code: true, title: true } } } },
  files: { orderBy: { sortOrder: "asc" }, include: { upload: true } },
  _count: { select: { costs: true } },
} as const;
type Row = Prisma.AssessmentContractGetPayload<{ include: typeof include }>;

function toDto(r: Row): ContractDto {
  const total = Number(r.totalAmount);
  const centers = r.centers.map((c) => ({
    centerId: c.centerId,
    code: c.center.code,
    title: c.center.title,
    amount: Number(c.amount),
    basis: c.basis,
  }));
  return {
    id: r.id,
    number: r.number,
    title: r.title,
    provider: r.provider,
    startDate: isoDate(r.startDate),
    endDate: isoDate(r.endDate),
    totalAmount: total,
    currency: currencyOf(r.currency).value as Currency,
    currencyLabel: currencyOf(r.currency).label,
    status: contractStatusOf(r.status).value as ContractStatus,
    statusLabel: contractStatusOf(r.status).label,
    description: r.description,
    centers,
    unallocated: total - centers.reduce((n, c) => n + c.amount, 0),
    files: r.files.map((f) => toUploadDto(f.upload)),
    costCount: r._count.costs,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

export async function getContractDto(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await db.assessmentContract.findUnique({ where: { id }, include });
  return r ? toDto(r) : null;
}

/**
 * Centres exist; documents are the contract's own or fresh uploads of the actor; a centre whose
 * costs are paid under this contract cannot be dropped from it, and the currency cannot change
 * while costs point at the contract (they would silently disagree).
 */
async function validate(actor: CurrentUser, v: ContractValues, id?: string) {
  const ids = v.centers.map((c) => c.centerId);
  if ((await db.assessmentCenter.count({ where: { id: { in: ids } } })) !== ids.length) {
    throw badRequest("کانون انتخاب‌شده معتبر نیست", { centers: "یکی از کانون‌ها یافت نشد" });
  }
  const current = id
    ? await db.assessmentContract.findUnique({
        where: { id },
        select: { currency: true, files: { select: { uploadId: true } }, costs: { select: { centerId: true, currency: true } } },
      })
    : null;
  if (id && !current) throw notFound();
  const kept = new Set(current?.files.map((f) => f.uploadId) ?? []);
  const ids2 = v.files.map((f) => f.uploadId);
  if (new Set(ids2).size !== ids2.length) throw badRequest("یک فایل دو بار آمده است", { files: "تکراری" });
  for (const [i, fid] of ids2.entries()) {
    if (!kept.has(fid)) await assertAttachableUpload(actor, fid, CONTRACT_FILE_MIMES, `files.${i}.uploadId`);
  }
  const used = new Set(current?.costs.map((c) => c.centerId) ?? []);
  const dropped = [...used].filter((c) => !ids.includes(c));
  if (dropped.length) {
    throw conflict("هزینه‌های یکی از کانون‌ها زیر این قرارداد ثبت شده؛ ابتدا آن هزینه‌ها را از قرارداد جدا کنید", {
      centers: "کانون دارای هزینه حذف نمی‌شود",
    });
  }
  if (current?.costs.length && current.currency !== v.currency) {
    throw conflict("برای این قرارداد هزینه ثبت شده است؛ واحد پول آن تغییر نمی‌کند", { currency: "ثابت" });
  }
  return [...kept].filter((f) => !ids2.includes(f));
}

const data = (v: ContractValues) => ({
  number: v.number.trim(),
  title: v.title.trim(),
  provider: v.provider.trim(),
  startDate: v.startDate,
  endDate: v.endDate,
  totalAmount: v.totalAmount,
  currency: v.currency,
  status: v.status,
  description: v.description?.trim() || null,
});
const centers = (v: ContractValues) =>
  v.centers.map((c, i) => ({ centerId: c.centerId, amount: c.amount, basis: c.basis?.trim() || null, sortOrder: i + 1 }));
const files = (v: ContractValues) => v.files.map((f, i) => ({ uploadId: f.uploadId, sortOrder: i + 1 }));

export const contractService: CrudService<ContractValues, ContractValues, ContractDto> = {
  /** `?centerId=` keeps the contracts covering one centre. */
  async list(_user, query) {
    const centerId = query.get("centerId");
    const rows = await db.assessmentContract.findMany({
      where: centerId ? { centers: { some: { centerId } } } : {},
      include,
      orderBy: [{ startDate: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    });
    return rows.map(toDto);
  },
  async get(_user, id) {
    return getContractDto(id);
  },
  async create(user, v) {
    await validate(user, v);
    const r = await db.assessmentContract.create({
      data: { ...data(v), centers: { create: centers(v) }, files: { create: files(v) } },
    });
    return (await getContractDto(r.id))!;
  },
  async update(user, id, v) {
    const removed = await validate(user, v, id);
    await db.assessmentContract.update({
      where: { id },
      data: {
        ...data(v),
        centers: { deleteMany: {}, create: centers(v) },
        files: { deleteMany: {}, create: files(v) },
      },
    });
    await dropUploads(removed);
    return (await getContractDto(id))!;
  },
  /**
   * Only a contract with no centre and no cost is deleted (a typo); anything with financial history
   * is kept and closed with the status «لغوشده» instead (D-1406).
   */
  async remove(_user, id) {
    const r = await db.assessmentContract.findUnique({
      where: { id },
      select: { _count: { select: { centers: true, costs: true } }, files: { select: { uploadId: true } } },
    });
    if (!r) throw notFound();
    if (r._count.centers || r._count.costs) {
      throw conflict("این قرارداد به کانون یا هزینه وصل است و حذف نمی‌شود؛ وضعیت آن را «لغوشده» کنید");
    }
    await db.assessmentContract.delete({ where: { id } });
    await dropUploads(r.files.map((f) => f.uploadId));
  },
};

/** Contract options for a centre's cost form (contracts covering the centre). */
export async function centreContractOptions(centerId: string) {
  const rows = await db.assessmentContract.findMany({
    where: { centers: { some: { centerId } } },
    select: { id: true, number: true, title: true, currency: true },
    orderBy: { number: "asc" },
  });
  return rows.map((r) => ({ value: r.id, label: `${r.number} — ${r.title} (${currencyOf(r.currency).label})` }));
}

/** The upload id if it is a document of this contract (download route). */
export async function contractFileId(contractId: string, uploadId: string) {
  const f = await db.assessmentContractFile.findUnique({
    where: { contractId_uploadId: { contractId, uploadId } },
    select: { uploadId: true },
  });
  return f?.uploadId ?? null;
}
