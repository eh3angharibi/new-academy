import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CrudService } from "@/lib/crud";
import { isoDate } from "@/lib/date-fa";
import { db } from "@/lib/db";
import { badRequest, conflict, notFound } from "@/lib/errors";
import { fullName } from "@/lib/utils";
import {
  contractStatusOf,
  costCategoryOf,
  costKindOf,
  costStatusOf,
  currencyOf,
  shareMethodOf,
  type ContractStatus,
  type CostKind,
  type CostStatus,
  type Currency,
  type ShareMethod,
} from "./kinds";
import { centreFinance, sharesOf, type CostInput } from "./rules";
import type { CentreFinanceDto, CostDto, CostValues } from "./schema";

const person = { select: { firstName: true, lastName: true } } as const;
const include = {
  contract: { select: { number: true } },
  candidate: { select: { person } },
  shares: { include: { candidate: { select: { person, createdAt: true } } } },
} as const;
type Row = Prisma.AssessmentCenterCostGetPayload<{ include: typeof include }>;

/** Shares in a stable order (candidate's nomination order) so the equal-split remainder is reproducible. */
const ordered = (r: Row) =>
  [...r.shares].sort(
    (a, b) => a.candidate.createdAt.getTime() - b.candidate.createdAt.getTime() || a.candidateId.localeCompare(b.candidateId),
  );

const toInput = (r: Row): CostInput => ({
  id: r.id,
  title: r.title,
  kind: costKindOf(r.kind).value as CostKind,
  category: r.category,
  amount: Number(r.amount),
  currency: r.currency,
  status: r.status,
  method: r.method ? (shareMethodOf(r.method).value as ShareMethod) : null,
  candidateId: r.candidateId,
  contractId: r.contractId,
  shares: ordered(r).map((s) => ({ candidateId: s.candidateId, amount: s.amount === null ? null : Number(s.amount) })),
});

function toDto(r: Row): CostDto {
  const computed = new Map(sharesOf({ ...toInput(r), status: "active" }).map((s) => [s.candidateId, s]));
  return {
    id: r.id,
    centerId: r.centerId,
    contractId: r.contractId,
    contractNumber: r.contract?.number ?? null,
    kind: costKindOf(r.kind).value as CostKind,
    kindLabel: costKindOf(r.kind).label,
    category: r.category,
    categoryLabel: costCategoryOf(r.category).label,
    title: r.title,
    amount: Number(r.amount),
    currency: currencyOf(r.currency).value as Currency,
    incurredOn: isoDate(r.incurredOn),
    candidateId: r.candidateId,
    candidateName: r.candidate ? fullName(r.candidate.person) : null,
    method: r.method ? (shareMethodOf(r.method).value as ShareMethod) : null,
    methodLabel: r.method ? shareMethodOf(r.method).label : null,
    shares: ordered(r).map((s) => ({
      candidateId: s.candidateId,
      fullName: fullName(s.candidate.person),
      amount: s.amount === null ? null : Number(s.amount),
      computed: computed.get(s.candidateId)?.amount ?? 0,
      basis: computed.get(s.candidateId)?.basis ?? "",
    })),
    status: costStatusOf(r.status).value as CostStatus,
    statusLabel: costStatusOf(r.status).label,
    voidReason: r.voidReason,
    note: r.note,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

export async function getCostDto(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await db.assessmentCenterCost.findUnique({ where: { id }, include });
  return r ? toDto(r) : null;
}

/** People belong to the centre; the contract covers the centre in the same currency. */
async function validate(v: CostValues) {
  const center = await db.assessmentCenter.findUnique({
    where: { id: v.centerId },
    select: { candidates: { select: { id: true } } },
  });
  if (!center) throw badRequest("کانون معتبر نیست", { centerId: "کانون یافت نشد" });
  const mine = new Set(center.candidates.map((c) => c.id));
  if (v.kind === "direct" && !mine.has(v.candidateId!)) {
    throw badRequest("این فرد شرکت‌کننده‌ی همین کانون نیست", { candidateId: "شرکت‌کننده‌ی این کانون نیست" });
  }
  v.shares.forEach((s, i) => {
    if (v.kind === "shared" && !mine.has(s.candidateId)) {
      throw badRequest("این فرد شرکت‌کننده‌ی همین کانون نیست", { [`shares.${i}.candidateId`]: "شرکت‌کننده‌ی این کانون نیست" });
    }
  });
  if (v.contractId) {
    const link = await db.assessmentContractCenter.findUnique({
      where: { contractId_centerId: { contractId: v.contractId, centerId: v.centerId } },
      select: { contract: { select: { currency: true } } },
    });
    if (!link) throw badRequest("این قرارداد این کانون را پوشش نمی‌دهد", { contractId: "قرارداد این کانون نیست" });
    if (link.contract.currency !== v.currency) {
      throw badRequest("واحد پول هزینه با واحد پول قرارداد یکی نیست", { currency: "مثل قرارداد" });
    }
  }
}

const data = (v: CostValues) => ({
  centerId: v.centerId,
  contractId: v.contractId,
  kind: v.kind,
  category: v.category,
  title: v.title.trim(),
  amount: v.amount,
  currency: v.currency,
  incurredOn: v.incurredOn,
  candidateId: v.kind === "direct" ? v.candidateId : null,
  method: v.kind === "shared" ? v.method : null,
  status: v.status,
  voidReason: v.status === "void" ? v.voidReason?.trim() || null : null,
  note: v.note?.trim() || null,
});
const shares = (v: CostValues) =>
  v.kind === "shared"
    ? v.shares.map((s) => ({ candidateId: s.candidateId, amount: v.method === "manual" ? s.amount : null }))
    : [];

export const costService: CrudService<CostValues, CostValues, CostDto> = {
  /** `?centerId=` (the centre page). */
  async list(_user, query) {
    const centerId = query.get("centerId");
    const rows = await db.assessmentCenterCost.findMany({
      where: centerId ? { centerId } : {},
      include,
      orderBy: [{ incurredOn: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
    });
    return rows.map(toDto);
  },
  async get(_user, id) {
    return getCostDto(id);
  },
  async create(_user, v) {
    if (v.status === "void") throw badRequest("هزینه‌ی تازه باطل ثبت نمی‌شود", { status: "فعال" });
    await validate(v);
    const r = await db.assessmentCenterCost.create({ data: { ...data(v), shares: { create: shares(v) } } });
    return (await getCostDto(r.id))!;
  },
  /** A void cost is closed history: it is not edited again (D-1406). */
  async update(_user, id, v) {
    const cur = await db.assessmentCenterCost.findUnique({ where: { id }, select: { centerId: true, status: true } });
    if (!cur) throw notFound();
    if (cur.centerId !== v.centerId) throw badRequest("کانون هزینه قابل تغییر نیست");
    if (cur.status === "void") throw conflict("این هزینه باطل شده و دیگر ویرایش نمی‌شود");
    await validate(v);
    await db.assessmentCenterCost.update({
      where: { id },
      data: { ...data(v), shares: { deleteMany: {}, create: shares(v) } },
    });
    return (await getCostDto(id))!;
  },
  async remove() {
    throw conflict("هزینه‌ی ثبت‌شده حذف نمی‌شود؛ برای کنار گذاشتن آن، در ویرایش وضعیت را «باطل‌شده» کنید");
  },
};

/** The centre's finance panel: contracts with this centre's share, costs, totals, people, issues. */
export async function centreFinanceDto(centerId: string): Promise<CentreFinanceDto> {
  const [links, costRows, candidates] = await Promise.all([
    db.assessmentContractCenter.findMany({
      where: { centerId },
      include: { contract: true },
      orderBy: { contract: { number: "asc" } },
    }),
    db.assessmentCenterCost.findMany({
      where: { centerId },
      include,
      orderBy: [{ incurredOn: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
    }),
    db.assessmentCandidate.findMany({
      where: { centerId },
      select: { id: true, status: true, person },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const contracts = links.map((l) => ({
    id: l.contract.id,
    number: l.contract.number,
    title: l.contract.title,
    provider: l.contract.provider,
    status: contractStatusOf(l.contract.status).value as ContractStatus,
    statusLabel: contractStatusOf(l.contract.status).label,
    currency: currencyOf(l.contract.currency).value as Currency,
    totalAmount: Number(l.contract.totalAmount),
    share: Number(l.amount),
    basis: l.basis,
  }));
  const result = centreFinance({
    contracts: contracts.map((c) => ({ ...c, totalAmount: c.totalAmount })),
    costs: costRows.map(toInput),
    candidates: candidates.map((c) => ({ id: c.id, fullName: fullName(c.person), status: c.status })),
    currencyLabel: (code) => currencyOf(code).label,
  });
  return { contracts, costs: costRows.map(toDto), candidates: candidates.length, ...result };
}
